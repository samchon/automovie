import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import type {
  IAutoMovieAffordance,
  IAutoMovieHumanCanonicalBody,
  IAutoMovieModelPart,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionHumanVerdicts,
  IAutoMoviePose,
  IAutoMovieRigidTransform,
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
import { PlaygroundObjects } from "../../playground/package/PlaygroundObjects";
import { PlaygroundPerformance } from "../../playground/package/PlaygroundPerformance";
import { playgroundWaterLaw } from "../../playground/package/playgroundWaterLaw";
import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import type { IPlaygroundRefusal } from "../../playground/structures/IPlaygroundRefusal";
import type { IPlaygroundTimeline } from "../../playground/structures/IPlaygroundTimeline";
import type { IPlaygroundVerdicts } from "../../playground/structures/IPlaygroundVerdicts";
import { SceneTrack } from "../../scenes/SceneTrack";
import { SceneArchetype } from "../../scenes/package/SceneArchetype";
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
  const rests: Map<string, { bones: ITake.IFigure["bones"]; order: string[] }> =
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
  let last: {
    key: string;
    performance: AutoMovieMotionHumanPerformance;
  } | null = null;

  /**
   * Answer one request.
   *
   * @param request The request.
   * @returns The answer, and the buffers to transfer with it.
   */
  export function answer(request: ITakeRequest): {
    response: ITakeResponse;
    transfer: ArrayBuffer[];
  } {
    try {
      if (request.kind === "verdicts")
        return {
          response: {
            kind: "verdicts",
            id: request.id,
            verdicts: verdicts(request.composition),
          },
          transfer: [],
        };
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
    if (PlaygroundMotionRefusal.is(error))
      return error.errors.map(PlaygroundMotionRefusal.describe).join("\n");
    if (PlaygroundConstraintRefusal.is(error))
      return error.errors.map(({ path, reason, fix }) =>
        `${error.subject} ${path}: ${reason}. ${fix}`,
      ).join("\n");
    if (ArchetypeRegistry.isConstructionFailure(error))
      return error.errors.map(ArchetypeRegistry.describeError).join("\n");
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
            refusal: motionRefusals(entity.errors, entity.warnings),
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
    let refused: IPlaygroundRefusal | undefined;
    const waterTimes: number[] = [];
    try {
      const oceans = playgroundWaterLaw.oceans(composition);
      const result: PlaygroundPerformance.IResult = PlaygroundPerformance.prepare(
        composition,
        oceans,
      );
      if (!result.success) {
        refused = motionRefusals(result.errors, result.warnings);
        if (!preview) return { refusal: refused, value: null };
      }
      const built = result.value;
      if (observe !== undefined) prepared = performance.now();
      const duration: number = built.performance.end;
      const textiles = built.textiles === undefined
        ? undefined
        : prepareTakeTextiles(built, objects);
      const readers: ((seconds: number) => SceneTrack.IPlacement[])[] =
        objects.map(propReader(built.performance, composition.performers));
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
      const water: ITake.IWater[] = Array.from(
        oceans.values(),
        ({ law, object, surface }) =>
          playgroundWaterLaw(law, object, duration, undefined, surface)(waterTimes),
      );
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
      };
      if (refused !== undefined) return { refusal: refused, value: take };
      retain?.(built.performance);
      return take;
    } catch (error) {
      const failure = refusal(error, sampling ? "sampling the human take" : "preparing the human take");
      const warnings = [...(refused?.warnings ?? []), ...(failure.warnings ?? [])];
      return {
        refusal: refused === undefined ? failure : {
          ...refused,
          message: `${refused.message}\n${failure.message}`,
          errors: [...(refused.errors ?? []), ...(failure.errors ?? [])],
          ...(warnings.length === 0 ? {} : { warnings }),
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
    performers: readonly IPlaygroundComposition.IPerformer[],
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
        ? SceneArchetype.model(
            object,
            PlaygroundObjects.measure(object, performers),
          )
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
            const posed: SceneArchetype.Model =
              Object.keys(state).length === 0 ? model : model.articulate(state);
            parts = posed.parts
              .filter((part: IAutoMovieModelPart): boolean =>
                moving.has(part.id),
              )
              .map((part: IAutoMovieModelPart): SceneTrack.IPlacement => {
                const transform: IAutoMovieModelPart["transform"] =
                  part.transform;
                return {
                  bone: SceneTrack.PROP_PART + part.id,
                  position:
                    transform === null
                      ? [0, 0, 0]
                      : [
                          transform.translation.x,
                          transform.translation.y,
                          transform.translation.z,
                        ],
                  rotation:
                    transform === null
                      ? [0, 0, 0, 1]
                      : [
                          transform.rotation.x,
                          transform.rotation.y,
                          transform.rotation.z,
                          transform.rotation.w,
                        ],
                };
              });
            previous = key;
          }
        }
        return [
          {
            bone: PROP,
            position: [frame.position.x, frame.position.y, frame.position.z],
            rotation: [
              frame.rotation.x,
              frame.rotation.y,
              frame.rotation.z,
              frame.rotation.w,
            ],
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
   * @returns The report.
   * @throws The preparation findings when a strict report cannot be built.
   */
  export function verdicts(
    composition: IPlaygroundComposition,
  ): IPlaygroundVerdicts {
    const key: string = JSON.stringify(composition);
    if (last?.key !== key) {
      last = null;
      last = { key, performance: PlaygroundPerformance.build(composition).performance };
    }
    const { performance } = last;
    const report: IAutoMovieMotionHumanVerdicts.IReport =
      AutoMovieMotionHumanVerdicts.read(performance);
    return {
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
    };
  }

  /** A figure's rest bones and the order its placements come in. */
  function rest(figure: PlaygroundPerformance.IFigure): {
    bones: ITake.IFigure["bones"];
    order: string[];
  } {
    const known:
      | { bones: ITake.IFigure["bones"]; order: string[] }
      | undefined = rests.get(figure.body);
    if (known !== undefined) return known;
    const display: ReturnType<typeof AutoMovieHumanCanonicalBody.display> =
      AutoMovieHumanCanonicalBody.display(figure.canonical);
    const made: { bones: ITake.IFigure["bones"]; order: string[] } = {
      bones: display.bones,
      order: display.posed.map((p: { bone: string }): string => p.bone),
    };
    rests.set(figure.body, made);
    return made;
  }

  /** Convert a failed preparation or structural exception to an editor refusal. */
  function refusal(error: unknown, operation: string): IPlaygroundRefusal {
    if (PlaygroundMotionRefusal.is(error))
      return motionRefusals(error.errors, error.warnings);
    if (PlaygroundConstraintRefusal.is(error)) {
      const first = error.errors[0]!;
      return {
        kind: first.kind,
        message: describeThrown(error, operation),
        performer: first.location?.subject ?? error.subject,
        act: first.location?.act ?? "",
        instance: first.location?.instance ?? 0,
        axis: first.path,
        value: first.value,
        feasible: first.feasible ? first.expected : null,
        alternatives: [],
        fix: first.fix,
        errors: error.errors,
      };
    }
    const archetype = ArchetypeRegistry.isConstructionFailure(error)
      ? error
      : ArchetypeRegistry.isArchetypeError(error) ? { errors: [error] } : undefined;
    if (archetype !== undefined) {
      const first = archetype.errors[0]!;
      const warnings = "warnings" in archetype ? archetype.warnings : undefined;
      return {
        kind: first.kind,
        message: describeThrown(error, operation),
        performer: "",
        act: "",
        instance: 0,
        axis: first.axis,
        value: first.value,
        feasible: first.feasible?.kind === "alternatives"
          ? first.feasible.values.join(", ") || "none"
          : first.feasible === null ? null : first.expected,
        alternatives: first.feasible?.kind === "alternatives" ? [...first.feasible.values] : [],
        fix: first.fix,
        errors: archetype.errors,
        ...(warnings === undefined ? {} : { warnings }),
      };
    }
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
  function motionRefusals(
    errors: readonly IAutoMovieMotionError[],
    warnings?: readonly IAutoMovieMotionError[],
  ): IPlaygroundRefusal {
    const error: IAutoMovieMotionError = errors[0]!;
    return {
      kind: error.kind,
      message: errors.map(PlaygroundMotionRefusal.describe).join("\n"),
      performer: error.performer,
      act: error.act,
      instance: error.instance,
      axis: error.axis,
      value: error.value,
      feasible: error.feasible === null ? null : error.expected,
      alternatives: error.feasible?.kind === "alternatives" ? [...error.feasible.values] : [],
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
      performance as unknown as {
        overlays?: (subject: string) => readonly IAutoMovieMotionHumanSegment[];
      }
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
}
