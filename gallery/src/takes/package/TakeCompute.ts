import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import type {
  IAutoMovieAffordance,
  IAutoMovieError,
  IAutoMovieHumanCanonicalBody,
  IAutoMovieModelPart,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionHumanVerdicts,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
  IAutoMovieResult,
} from "@automovie/interface";
import {
  type AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanVerdicts,
} from "@automovie/motions";
import { AutoMovieRenderFrameGrid } from "@automovie/render";

import { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";
import { PlaygroundBodies } from "../../playground/package/PlaygroundBodies";
import { PlaygroundChain } from "../../playground/package/PlaygroundChain";
import { PlaygroundConstraintRefusal } from "../../playground/package/PlaygroundConstraintRefusal";
import { PlaygroundMotionRefusal } from "../../playground/package/PlaygroundMotionRefusal";
import { PlaygroundPerformance } from "../../playground/package/PlaygroundPerformance";
import { playgroundWaterLaw } from "../../playground/package/playgroundWaterLaw";
import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import type { IPlaygroundRefusal } from "../../playground/structures/IPlaygroundRefusal";
import type { IPlaygroundTimeline } from "../../playground/structures/IPlaygroundTimeline";
import type { IPlaygroundVerdicts } from "../../playground/structures/IPlaygroundVerdicts";
import { SceneTrack } from "../../scenes/SceneTrack";
import type { SceneArchetype } from "../../scenes/package/SceneArchetype";
import type { ITake } from "../structures/ITake";
import type { ITakeRequest } from "../structures/ITakeRequest";
import type { ITakeResponse } from "../structures/ITakeResponse";
import { prepareTakeTextiles } from "./prepareTakeTextiles";
import { takeEntityMotion } from "./takeEntityMotion";

/**
 * What the take worker computes with the packages: a composition's take and its
 * verdicts. The scene views, the playground and the build's bake reach the
 * packages only through here, so a scene shows the performance the playground
 * shows for the same composition.
 *
 * Nothing here touches the page or the worker's scope, so a Node test calls it
 * directly.
 */
export namespace TakeCompute {
  /** The entry name of a prop's frame in a track. */
  export const PROP: string = "frame";

  /** Each body's rest bones and track order, read once per worker. */
  const rests: Map<string, IRestDisplay> =
    new Map();

  /**
   * An optional observation of the build, frame and packing stages of this
   * take. The human performance is available for character compositions.
   */
  export type Observe = (
    performance: AutoMovieMotionHumanPerformance | undefined,
    preparationMs: number,
    samplingMs: number,
    packingMs: number,
  ) => void;

  /** The drawable value of a successfully sampled preview remains refused. */
  interface IRefusedTake {
    refusal: IPlaygroundRefusal;
    value: ITake | null;
  }

  /**
   * The browser worker's last performance, held for a verdict request on the
   * same composition. Build-time callers already receive a performance through
   * their observer and do not retain it between takes.
   */
  let last: IRetainedPerformance | null = null;

  /**
   * Answer one request.
   *
   * @param request The request.
   * @returns The answer, and the buffers to transfer with it.
   */
  export function answer(request: ITakeRequest): ITransferableTake {
    try {
      if (request.kind === "verdicts") {
        const report = verdicts(request.composition);
        return {
          response: report.value === null
            ? { kind: "refusal", id: request.id, value: null, refusal: admissionRefusals(report.errors, report.warnings) }
            : { kind: "verdicts", id: request.id, verdicts: report.value },
          transfer: [],
        };
      }
      last = null;
      const made: ITake | IRefusedTake = compute(
        request.composition,
        request.fps,
        request.preview === true,
        undefined,
        (performance): void => {
          last = { key: JSON.stringify(request.composition), performance };
        },
      );
      return "track" in made
        ? {
            response: { kind: "take", id: request.id, take: made },
            transfer: [made.track.values.buffer as ArrayBuffer],
          }
        : {
            response: { kind: "refusal", id: request.id, ...made },
            transfer: made.value === null ? [] : [made.value.track.values.buffer as ArrayBuffer],
          };
    } catch (error) {
      return {
        response: {
          kind: "error",
          id: request.id,
          message: describeThrown(error, `handling the ${request.kind} request`),
        },
        transfer: [],
      };
    }
  }

  /** Describe a thrown value with the operation that received it. */
  export function describeThrown(error: unknown, operation: string): string {
    if (ArchetypeRegistry.isArchetypeError(error))
      return ArchetypeRegistry.describeError(error);
    if (error instanceof Error) return error.message;
    let detail: string;
    try {
      detail = String(error).split(/\r?\n/u, 1)[0]!;
    } catch {
      detail = "the value has no text representation";
    }
    return `A non-Error ${typeof error} was thrown while ${operation}: ${detail}`;
  }

  /**
   * Compute a composition's take: plan it, then pose every figure and place
   * every prop at each frame of the rate and at the exact end.
   *
   * Planning costs seconds and each pose tens of milliseconds, which is why
   * this runs in a worker and the rate is a parameter.
   *
   * @param composition The composition.
   * @param fps Frames a second of the track.
   * @param observe An optional local measurement of the built performance and
   *   of the stages that produced and packed its frame samples.
   * @param retain An optional consumer that will read the completed human
   *   performance again, such as a subsequent browser verdict request.
   * @returns The take, or the refusal the packages gave while planning it or
   *   posing a frame.
   */
  export function take(
    composition: IPlaygroundComposition,
    fps: number,
    observe?: Observe,
    retain?: (performance: AutoMovieMotionHumanPerformance) => void,
  ): ITake | IPlaygroundRefusal {
    const result = compute(composition, fps, false, observe, retain);
    return "track" in result ? result : result.refusal;
  }

  /** Compute one film, admitting a refused value only for the browser preview. */
  function compute(
    composition: IPlaygroundComposition,
    fps: number,
    preview: boolean,
    observe?: Observe,
    retain?: (performance: AutoMovieMotionHumanPerformance) => void,
  ): ITake | IRefusedTake {
    if (composition.entityMotion !== undefined) {
      try {
        if (composition.water !== undefined)
          throw new Error("An entity study declares its water with its entity laws");
        const entity = takeEntityMotion(
          composition,
          composition.entityMotion,
          fps,
          PROP,
          preview,
          observe === undefined
            ? undefined
            : (prepared, sampled, packed): void => observe(undefined, prepared, sampled, packed),
        );
        if (!entity.success)
          return {
            refusal: admissionRefusals(entity.errors, entity.warnings),
            value: entity.value,
          };
        return entity.value;
      } catch (error: unknown) {
        return { refusal: refusal(error, "preparing or sampling the entity take"), value: null };
      }
    }
    const frames: SceneTrack.IPlacement[][][] = [];
    const objects: IPlaygroundComposition.IObject[] = composition.objects ?? [];
    const props: string[] = objects.map(
      (o: IPlaygroundComposition.IObject): string => o.subject,
    );

    // A law may refuse while a frame is posed as well as while the chain is
    // planned; both are the composition's refusal.
    const started: number = observe === undefined ? 0 : performance.now();
    let prepared: number = 0;
    let sampling: boolean = false;
    const errors: IAutoMovieError[] = [];
    const warnings: IAutoMovieError[] = [];
    const waterTimes: number[] = [];
    const sampleErrors: IAutoMovieError[] = [];
    const sampleWarnings: IAutoMovieError[] = [];
    const refuse = (): IRefusedTake => ({
      refusal: admissionRefusals([...errors, ...sampleErrors], [...warnings, ...sampleWarnings]),
      value: null,
    });
    const sampleFindings = new Set<string>();
    const sample = (finding: IAutoMovieError): void => {
      const witness = `${finding.domain}:${finding.kind}:${finding.location?.subject}:${finding.path}:${finding.reason}`;
      if (sampleFindings.has(witness)) return;
      sampleFindings.add(witness);
      (finding.severity === "warning" ? sampleWarnings : sampleErrors).push(finding);
    };
    try {
      const waterSetup = playgroundWaterLaw.oceans(composition);
      warnings.push(...(waterSetup.warnings ?? []));
      if (!waterSetup.success) {
        errors.push(...waterSetup.errors);
        if (!preview) return refuse();
      }
      const oceans = waterSetup.value;
      const result = PlaygroundPerformance.prepare(
        composition,
        oceans,
        sample,
      );
      warnings.push(...(result.warnings ?? []));
      if (!result.success) {
        errors.push(...result.errors);
        if (!preview || result.value === null) return refuse();
      }
      const built = result.value;
      if (observe !== undefined) prepared = performance.now();
      const duration: number = built.performance.end;
      const textiles = built.textiles === undefined
        ? undefined
        : prepareTakeTextiles(built, objects);
      const readers: ((seconds: number) => SceneTrack.IPlacement[])[] =
        objects.map(propReader(built.performance, built.models, sample));
      const lastFrame: number = AutoMovieRenderFrameGrid.last(duration, fps);
      // Each body's rest bones and carrier offsets are the same at every
      // frame, so they are prepared once per figure.
      const displays: IAutoMovieHumanCanonicalBody.IDisplay[] =
        built.figures.map(
          (
            figure: PlaygroundPerformance.IFigure,
          ): IAutoMovieHumanCanonicalBody.IDisplay =>
            AutoMovieHumanCanonicalBody.prepareDisplay(figure.canonical),
        );
      const poses: ((t: number) => IAutoMoviePose)[] = built.figures.map(
        (figure: PlaygroundPerformance.IFigure): ((t: number) => IAutoMoviePose) =>
          built.performance.pose(figure.subject),
      );
      sampling = true;
      for (let k: number = 0; k <= lastFrame; k++) {
        const seconds: number = AutoMovieRenderFrameGrid.time(k, duration, fps);
        textiles?.sample(seconds);
        if (oceans.size > 0) waterTimes.push(seconds);
        frames.push([
          ...built.figures.map(
            (
              _figure: PlaygroundPerformance.IFigure,
              index: number,
            ): SceneTrack.IPlacement[] =>
              displays[index]!.posed(poses[index]!(seconds)),
          ),

          ...readers.map(
            (
              read: (seconds: number) => SceneTrack.IPlacement[],
            ): SceneTrack.IPlacement[] => read(seconds),
          ),
        ]);
      }
      const water: ITake.IWater[] = [];
      for (const { law, object, surface } of oceans.values()) {
        const preparedWater = playgroundWaterLaw(law, object, duration, undefined, surface);
        warnings.push(...(preparedWater.warnings ?? []));
        if (!preparedWater.success) {
          errors.push(...preparedWater.errors);
          if (!preview) return refuse();
        }
        if (preparedWater.value === null) continue;
        const sampledWater = preparedWater.value(waterTimes);
        warnings.push(...(sampledWater.warnings ?? []));
        if (!sampledWater.success) {
          errors.push(...sampledWater.errors);
          if (!preview) return refuse();
        }
        water.push(sampledWater.value);
      }
      if (!preview && sampleErrors.length > 0) return refuse();
      const sampled: number = observe === undefined ? 0 : performance.now();
      // Only the fitted costume pieces need their wearer's measure on the client.
      const fitted: Set<string> = new Set(
        objects.filter(SceneArchetype.fits).map(({ worn }) => worn.subject),
      );
      const figures: ITake.IFigure[] = built.figures.map(
        (figure: PlaygroundPerformance.IFigure): ITake.IFigure => ({
          subject: figure.subject,
          body: figure.body,
          bones: rest(figure).bones,
          ...(fitted.has(figure.subject)
            ? { measure: PlaygroundBodies.get(figure.body).body.measure }
            : {}),
        }),
      );
      const orders: string[][] = [
        ...built.figures.map(
          (figure: PlaygroundPerformance.IFigure): string[] => rest(figure).order,
        ),
        ...frames[0]!
          .slice(figures.length)
          .map((group: SceneTrack.IPlacement[]): string[] =>
            group.map((entry: SceneTrack.IPlacement): string => entry.bone),
          ),
      ];
      const values: SceneTrack.Values = SceneTrack.encode(frames, orders);
      observe?.(
        built.performance,
        prepared - started,
        sampled - prepared,
        performance.now() - sampled,
      );
      const take: ITake = {
        duration,
        track: { fps, frames: frames.length, duration, orders, values },
        reflection: [...AutoMovieHumanCanonicalBody.REFLECTION],
        figures,
        props,
        ...(water.length === 0 ? {} : { water }),
        ...(textiles === undefined ? {} : { textiles: textiles.tracks }),
        timeline: timeline(built.performance, composition),
        ...(warnings.length === 0 && sampleWarnings.length === 0
          ? {} : { warnings: [...warnings, ...sampleWarnings] }),
      };
      if (errors.length !== 0 || sampleErrors.length !== 0) return { ...refuse(), value: take };
      retain?.(built.performance);
      return take;
    } catch (error) {
      const failure = refusal(error, sampling ? "sampling the human take" : "preparing the human take");
      const prior = errors.length === 0 && sampleErrors.length === 0 ? undefined : refuse().refusal;
      const findings = [...warnings, ...sampleWarnings, ...(failure.warnings ?? [])];
      return {
        refusal: {
          ...(prior === undefined ? failure : {
            ...prior,
            message: `${prior.message}\n${failure.message}`,
            errors: [...(prior.errors ?? []), ...(failure.errors ?? [])],
          }),
          ...(findings.length === 0 ? {} : { warnings: findings }),
        },
        value: null,
      };
    }
  }

  /**
   * Read a prop's world frame and the local frames of the parts its native
   * articulation moves. The performance keeps each degree's last written value
   * at the end, so props with no written state need no part tracks.
   */
  function propReader(
    performance: AutoMovieMotionHumanPerformance,
    models: ReadonlyMap<string, SceneArchetype.Model>,
    observe: PlaygroundConstraintRefusal.ObserveSample,
  ): (
    object: IPlaygroundComposition.IObject,
  ) => (seconds: number) => SceneTrack.IPlacement[] {
    return (object: IPlaygroundComposition.IObject) => {
      const subject: string = object.subject;
      const propAt: (t: number) => IAutoMovieRigidTransform =
        performance.prop(subject);
      const stateAt: (t: number) => Record<string, number> =
        performance.state(subject);
      const driven: boolean =
        Object.keys(stateAt(performance.end)).length !== 0;
      const model: SceneArchetype.Model | null = driven
        ? models.get(subject) ?? null
        : null;
      const moving: Set<string> = new Set(
        model?.affordances.flatMap(
          (affordance: IAutoMovieAffordance): readonly string[] =>
            affordance.parts ?? [],
        ) ?? [],
      );
      let previous: string | undefined;
      let parts: SceneTrack.IPlacement[] = [];
      return (seconds: number): SceneTrack.IPlacement[] => {
        const frame: IAutoMovieRigidTransform = propAt(seconds);
        if (model !== null && moving.size !== 0) {
          const state: Record<string, number> = stateAt(seconds);
          const key: string = JSON.stringify(state);
          if (key !== previous) {
            const sampled = Object.keys(state).length === 0 ? undefined : model.articulate(state);
            if (sampled !== undefined) {
              for (const warning of sampled.warnings ?? [])
                observe(PlaygroundConstraintRefusal.sampled(warning, subject, seconds, frame.position));
              if (!sampled.success)
                for (const error of sampled.errors)
                  observe(PlaygroundConstraintRefusal.sampled(error, subject, seconds, frame.position));
            }
            const posed: SceneArchetype.Model = sampled?.value ?? model;
            parts = posed.parts
              .filter((part: IAutoMovieModelPart): boolean =>
                moving.has(part.id),
              )
              .map((part: IAutoMovieModelPart): SceneTrack.IPlacement => {
                const transform: IAutoMovieModelPart["transform"] =
                  part.transform;
                return {
                  bone: SceneTrack.PROP_PART + part.id,
                  position: transform?.translation ?? { x: 0, y: 0, z: 0 },
                  rotation: transform?.rotation ?? { x: 0, y: 0, z: 0, w: 1 },
                };
              });
            previous = key;
          }
        }
        return [
          {
            bone: PROP,
            position: { ...frame.position },
            rotation: { ...frame.rotation },
          },
          ...parts,
        ];
      };
    };
  }

  /**
   * Read the physical verdicts for a composition.
   *
   * The inspection samples the whole film.
   *
   * @param composition The composition, built again unless the browser worker
   *   already holds it for this request.
   * @returns The report or the findings that prevented preparation.
   */
  export function verdicts(
    composition: IPlaygroundComposition,
  ): IAutoMovieResult<IPlaygroundVerdicts, IAutoMovieError, IPlaygroundVerdicts | null> {
    const key: string = JSON.stringify(composition);
    if (last?.key !== key) {
      last = null;
      const prepared = PlaygroundPerformance.prepare(composition);
      if (!prepared.success) return { ...prepared, value: null };
      last = { key, performance: prepared.value.performance };
    }
    const { performance } = last;
    const report: IAutoMovieMotionHumanVerdicts.IReport =
      AutoMovieMotionHumanVerdicts.read(performance);
    const value: IPlaygroundVerdicts = {
      clean: report.clean,
      text: AutoMovieMotionHumanVerdicts.describe(report),
      findings: report.findings.map(
        (
          finding: IAutoMovieMotionHumanVerdicts.IFinding,
        ): IPlaygroundVerdicts.IFinding => ({
          ...finding,
          seconds: finding.time,
        }),
      ),
      ...(report.errors === undefined ? {} : { errors: report.errors }),
    };
    return report.errors === undefined || report.errors.length === 0
      ? { success: true, value }
      : { success: false, value, errors: report.errors };
  }

  /** A figure's rest bones and the order its placements come in. */
  function rest(figure: PlaygroundPerformance.IFigure): IRestDisplay {
    const known:
      | IRestDisplay
      | undefined = rests.get(figure.body);
    if (known !== undefined) return known;
    const display: ReturnType<typeof AutoMovieHumanCanonicalBody.display> =
      AutoMovieHumanCanonicalBody.display(figure.canonical);
    const made: IRestDisplay = {
      bones: display.bones,
      order: display.posed.map((p: Pick<SceneTrack.IPlacement, "bone">): string => p.bone),
    };
    rests.set(figure.body, made);
    return made;
  }

  /** Convert a failed preparation or structural exception to an editor refusal. */
  function refusal(error: unknown, operation: string): IPlaygroundRefusal {
    if (ArchetypeRegistry.isArchetypeError(error)) return admissionRefusals([error]);
    const missing = error instanceof PlaygroundChain.MissingAction;
    return {
      kind: missing ? "dependency" : "error",
      message: describeThrown(error, operation),
      performer: "",
      act: missing ? error.action : "",
      instance: 0,
      axis: "",
      value: null,
      feasible: null,
      alternatives: [],
      fix: "",
      ...(missing === false && error instanceof Error && error.stack !== undefined
        ? { stack: error.stack }
        : {}),
    };
  }

  /** Preserve every emitted SDK finding and the first finding's editor fields. */
  function admissionRefusals(
    errors: readonly IAutoMovieError[],
    warnings?: readonly IAutoMovieError[],
  ): IPlaygroundRefusal {
    const error = errors[0]!;
    const feasible = "feasible" in error ? error.feasible : null;
    return {
      kind: error.kind,
      message: errors.map((finding) =>
        finding.domain === "motion" ? PlaygroundMotionRefusal.describe(finding)
          : finding.domain === "archetype" ? ArchetypeRegistry.describeError(finding)
            : `${finding.path}: ${finding.reason}. ${finding.fix}`,
      ).join("\n"),
      performer: error.domain === "motion" ? error.performer : error.location?.subject ?? "",
      act: error.domain === "motion" ? error.act : error.location?.act ?? "",
      instance: error.domain === "motion" ? error.instance : error.location?.instance ?? 0,
      axis: error.domain === "motion" || error.domain === "archetype" ? error.axis : error.path,
      value: error.value,
      feasible: feasible == null ? null : error.expected,
      alternatives: feasible?.kind === "alternatives" ? [...feasible.values] : [],
      fix: error.fix,
      errors,
      ...(warnings === undefined ? {} : { warnings }),
    };
  }

  /**
   * The placed actions of every performer, with each action's named instants
   * inside its span.
   */
  function timeline(
    performance: AutoMovieMotionHumanPerformance,
    composition: IPlaygroundComposition,
  ): IPlaygroundTimeline {
    function span(
      segment: IAutoMovieMotionHumanSegment,
      overlay: boolean,
    ): IPlaygroundTimeline.ISpan {
      return {
        name: segment.name,
        id: segment.id,
        from: segment.entryTime,
        to: segment.end,
        overlay,
        events: segment.motion.events
          .map(
            (event): IPlaygroundTimeline.IEvent => ({
              name: event.name,
              seconds: segment.offset + event.time,
            }),
          )
          .filter(
            (event: IPlaygroundTimeline.IEvent): boolean =>
              event.seconds >= segment.entryTime - 1e-9 &&
              event.seconds <= segment.end + 1e-9,
          ),
      };
    }

    // `overlays` exists only on releases whose chain has `over`.
    const overlays:
      | ((subject: string) => readonly IAutoMovieMotionHumanSegment[])
      | undefined = (
      performance as unknown as IOverlayReader
    ).overlays;
    return {
      duration: performance.end,
      tracks: composition.performers.map(
        (
          performer: IPlaygroundComposition.IPerformer,
        ): IPlaygroundTimeline.ITrack => ({
          subject: performer.subject,
          spans: [
            ...performance
              .segments(performer.subject)
              .map(
                (s: IAutoMovieMotionHumanSegment): IPlaygroundTimeline.ISpan =>
                  span(s, false),
              ),
            ...(overlays === undefined
              ? []
              : overlays
                  .call(performance, performer.subject)
                  .map(
                    (
                      s: IAutoMovieMotionHumanSegment,
                    ): IPlaygroundTimeline.ISpan => span(s, true),
                  )),
          ],
        }),
      ),
    };
  }

  interface IRestDisplay {
    bones: ITake.IFigure["bones"];
    order: string[];
  }

  interface IRetainedPerformance {
    key: string;
    performance: AutoMovieMotionHumanPerformance;
  }

  interface ITransferableTake {
    response: ITakeResponse;
    transfer: ArrayBuffer[];
  }

  interface IOverlayReader {
    overlays?: (subject: string) => readonly IAutoMovieMotionHumanSegment[];
  }
}
