import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import type {
  IAutoMovieError,
  IAutoMovieModelPart,
  IAutoMovieMotionHumanVerdicts,
  IAutoMoviePerformanceReader,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { AutoMovieRenderFrameGrid } from "@automovie/render";

import { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";
import { prepareGalleryModel } from "../../archetypes/prepareGalleryModel";
import { PlaygroundBodies } from "../../playground/package/PlaygroundBodies";
import { PlaygroundConstraintRefusal } from "../../playground/package/PlaygroundConstraintRefusal";
import { PlaygroundPerformance } from "../../playground/package/PlaygroundPerformance";
import { playgroundRefusal } from "../../playground/package/playgroundRefusal";
import type { playgroundVehicleTrajectory } from "../../playground/package/playgroundVehicleTrajectory";
import { playgroundWaterLaw } from "../../playground/package/playgroundWaterLaw";
import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import type { IPlaygroundRefusal } from "../../playground/structures/IPlaygroundRefusal";
import type { IPlaygroundTimeline } from "../../playground/structures/IPlaygroundTimeline";
import type { IPlaygroundVerdicts } from "../../playground/structures/IPlaygroundVerdicts";
import { SceneTrack } from "../../scenes/SceneTrack";
import { SceneArchetype } from "../../scenes/package/SceneArchetype";
import { FILM_FPS } from "../FILM_FPS";
import type { ITake } from "../structures/ITake";
import type { ITakeRequest } from "../structures/ITakeRequest";
import type { ITakeResponse } from "../structures/ITakeResponse";
import { describeHumanVerdicts } from "./describeHumanVerdicts";
import { prepareTakeAttachments } from "./prepareTakeAttachments";
import { prepareTakeFigurePlacements } from "./prepareTakeFigurePlacements";
import { prepareTakeTextiles } from "./prepareTakeTextiles";
import { takeEntityMotion } from "./takeEntityMotion";

/** Shared computation for the scene player, playground and build. */
export namespace TakeCompute {
  /** The entry name of a prop's frame in a track. */
  export const PROP: string = "frame";

  /**
   * An optional observation of the build, frame and packing stages of this
   * take. The performance reader is available for character compositions.
   */
  export type Observe = (
    performance: IAutoMoviePerformanceReader | undefined,
    preparationMs: number,
    samplingMs: number,
    packingMs: number,
  ) => void;

  /** Last stage entered, even if no take or final timings are returned. */
  export type Enter = (stage: "preparation" | "recording" | "assembly") => void;

  /** Reuse a prepared performance reader and its findings on a later verdict request. */
  export type Retain = (
    performance: IAutoMoviePerformanceReader,
    warnings: readonly IAutoMovieError[],
  ) => void;

  /**
   * A prepared composition, recorded at any frame rate.
   *
   * After ozz-animation's sampling job, which binds its context once and runs
   * it for each requested ratio (`test/animation/runtime/sampling_job_tests.cc`,
   * `Cache`), every rate reads the same prepared performance.
   */
  export interface IPrepared {
    /**
     * Record every frame of the rate and the exact end. Only the first call
     * reports to the observer, retainer and stage listener; a later call reads
     * the same prepared readers and repeats the preparation's findings.
     *
     * @param fps Frames a second of the track.
     * @returns The take, or the refusal the packages gave while planning it or
     *   posing a frame.
     */
    record(fps: number): ITake | IPlaygroundRefusal;
  }

  /** The drawable value of a successfully sampled preview remains refused. */
  interface IRefusedTake {
    refusal: IPlaygroundRefusal;
    value: ITake | null;
  }

  /** One rate's recording of a prepared composition. */
  type Recorder = (fps: number) => ITake | IRefusedTake;

  /**
   * The last prepared audit-ready performance, held for a verdict request on
   * the same composition. Playback takes omit shapes and mass unless verdicts
   * request them on demand.
   */
  let last: IRetainedPerformance | null = null;

  /** Compute one request, preserving refusals separately from exceptions. */
  export function answer(request: ITakeRequest): ITakeResponse {
    try {
      if (request.kind === "verdicts")
        return { kind: "verdicts", verdicts: verdicts(request.composition) };
      last = null;
      const made: ITake | IRefusedTake = compute(
        request.composition,
        request.preview === true,
      )(request.fps);
      return "track" in made
        ? { kind: "take", take: made }
        : { kind: "refusal", ...made };
    } catch (error) {
      return {
        kind: "error",
        message: describeThrown(error, `handling the ${request.kind} request`),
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
   * @param composition The composition.
   * @param fps Frames a second of the track.
   * @param observe An optional local measurement of the built performance and
   *   of the stages that produced and packed its frame samples.
   * @param retain An optional consumer that will read the completed human
   *   performance again, such as a subsequent browser verdict request.
   * @param enter Observe stage transitions even when the take is refused.
   * @param demand Optional reader observations requested alongside playback.
   * @returns The take, or the refusal the packages gave while planning it or
   *   posing a frame.
   */
  export function take(
    composition: IPlaygroundComposition,
    fps: number,
    observe?: Observe,
    retain?: Retain,
    enter?: Enter,
    demand?: IAutoMoviePerformanceReader.IRequest,
  ): ITake | IPlaygroundRefusal {
    return prepare(composition, observe, retain, enter, demand).record(fps);
  }

  /**
   * Prepare a composition once to record it at several rates, as the profile
   * times the film rate and judges the scene rate of one preparation.
   *
   * @param composition The composition.
   * @param observe An optional measurement of the first recording and the
   *   preparation before it.
   * @param retain An optional consumer of the completed human performance,
   *   called by the first recording only.
   * @param enter Observe the preparation and the first recording's stages.
   * @param demand Optional reader observations requested alongside playback.
   * @returns The prepared composition.
   */
  export function prepare(
    composition: IPlaygroundComposition,
    observe?: Observe,
    retain?: Retain,
    enter?: Enter,
    demand?: IAutoMoviePerformanceReader.IRequest,
  ): IPrepared {
    const recorder: Recorder = compute(composition, false, observe, retain, enter, demand);
    return {
      record(fps: number): ITake | IPlaygroundRefusal {
        const result: ITake | IRefusedTake = recorder(fps);
        return "track" in result ? result : result.refusal;
      },
    };
  }

  /** Prepare one film, admitting a refused value only for the browser preview. */
  function compute(
    composition: IPlaygroundComposition,
    preview: boolean,
    observe?: Observe,
    retain?: Retain,
    enter?: Enter,
    demand?: IAutoMoviePerformanceReader.IRequest,
  ): Recorder {
    enter?.("preparation");
    if (composition.entityMotion !== undefined) {
      const failure = (error: unknown): IRefusedTake =>
        ({ refusal: refusal(error, "preparing or sampling the entity take"), value: null });
      let entity: ReturnType<typeof takeEntityMotion>;
      try {
        entity = takeEntityMotion(
          composition,
          composition.entityMotion,
          PROP,
          preview,
          observe === undefined
            ? undefined
            : (prepared, sampled, packed): void => observe(undefined, prepared, sampled, packed),
          enter,
        );
      } catch (error: unknown) {
        return (): IRefusedTake => failure(error);
      }
      return (fps: number): ITake | IRefusedTake => {
        try {
          const recorded = entity.record(fps);
          if (!recorded.success)
            return {
              refusal: playgroundRefusal(recorded.errors, recorded.warnings),
              value: recorded.value,
            };
          return recorded.value;
        } catch (error: unknown) {
          return failure(error);
        }
      };
    }
    // A law may refuse while a frame is posed as well as while the chain is
    // planned; both are the composition's refusal.
    const started: number = observe === undefined ? 0 : performance.now();
    const errors: IAutoMovieError[] = [];
    const warnings: IAutoMovieError[] = [];
    // A law can report a sampled finding while it is prepared. Each recording
    // replays these into its own first-occurrence observer before its frames.
    const preparedSamples: IAutoMovieError[] = [];
    let current: PlaygroundConstraintRefusal.ObserveSample = (finding: IAutoMovieError): void => {
      preparedSamples.push(finding);
    };
    const sample: PlaygroundConstraintRefusal.ObserveSample = (finding: IAutoMovieError): void => {
      current(finding);
    };
    const replay = (): ISampleFindings => {
      const found: ISampleFindings = { errors: [], warnings: [], observe: () => undefined };
      found.observe = PlaygroundConstraintRefusal.prepareSampleObserver(found.errors, found.warnings);
      for (const finding of preparedSamples) found.observe(finding);
      return found;
    };
    const refuse = (
      found: readonly IAutoMovieError[],
      warned: readonly IAutoMovieError[],
      samples: ISampleFindings,
    ): IRefusedTake => ({
      refusal: playgroundRefusal([...found, ...samples.errors], [...warned, ...samples.warnings]),
      value: null,
    });
    const settle = (value: IRefusedTake): Recorder => (): IRefusedTake => value;
    try {
      const waterSetup = playgroundWaterLaw.oceans(composition);
      warnings.push(...(waterSetup.warnings ?? []));
      if (!waterSetup.success) {
        errors.push(...waterSetup.errors);
        if (!preview) return settle(refuse(errors, warnings, replay()));
      }
      const oceans = waterSetup.value;
      const result = PlaygroundPerformance.prepare(
        composition,
        oceans,
        sample,
        true,
        demand,
      );
      warnings.push(...(result.warnings ?? []));
      const preparationWarnings: number = warnings.length;
      if (!result.success) {
        errors.push(...result.errors);
        if (!preview) return settle(refuse(errors, warnings, replay()));
      }
      const built = result.value;
      if (built === null) return settle(refuse(errors, warnings, replay()));
      const ready: PlaygroundPerformance.IBuilt = built;
      const duration: number = ready.performance.interval.end;
      const objects: IPlaygroundComposition.IObject[] = (composition.objects ?? []).filter(
        (object: IPlaygroundComposition.IObject): boolean => ready.models.has(object.subject),
      );
      const textileSetup = ready.textiles === undefined
        ? undefined
        : prepareTakeTextiles(ready, objects, composition.garments ?? []);
      for (const finding of textileSetup?.warnings ?? [])
        if (!warnings.includes(finding)) warnings.push(finding);
      if (textileSetup !== undefined && !textileSetup.success) {
        for (const finding of textileSetup.errors)
          if (!errors.includes(finding)) errors.push(finding);
        if (!preview) return settle(refuse(errors, warnings, replay()));
      }
      const textileSource = textileSetup?.value;
      if (errors.length > 0 && objects.length === 0 && ready.figures.length === 0)
        return settle(refuse(errors, warnings, replay()));
      const props = objects.map(({ subject }) => subject);
      const subjects = [...ready.figures.map(({ subject }) => subject), ...props];
      const figureOrders: string[][] = ready.figures.map((figure): string[] => {
        if (figure.bones === undefined)
          throw new Error(`Missing polygon bind for ${figure.subject}.`);
        return figure.bones.map(({ bone }) => bone);
      });
      const resolveFigures = prepareTakeFigurePlacements(ready.figures);
      // Custody spans are read once per preparation, independent of any rate.
      // A reader that throws refuses the take with its reason, as any
      // preparation failure does.
      const attachments: SceneTrack.IAttachment[] =
        prepareTakeAttachments(ready.performance, ready.figures, props);
      // The first recording that reaches an ocean prepares its law; a later
      // recording samples the same prepared law at its own frame times.
      const waterLaws: PreparedWater[] = [];
      let recorded: number = 0;
      const ORIGIN = { x: 0, y: 0, z: 0 } as const;
      return (fps: number): ITake | IRefusedTake => {
        const primary: boolean = recorded++ === 0;
        const timed: boolean = primary && observe !== undefined;
        const found: IAutoMovieError[] = [...errors];
        const warned: IAutoMovieError[] = [...warnings];
        const samples: ISampleFindings = replay();
        current = samples.observe;
        const sampleErrors: IAutoMovieError[] = samples.errors;
        const sampleWarnings: IAutoMovieError[] = samples.warnings;
        const waterTimes: number[] = [];
        let sampling: boolean = false;
        try {
          return record();
        } catch (error) {
          return failed(error, sampling ? "sampling the human take" : "preparing the human take", found, warned, samples);
        }
        function record(): ITake | IRefusedTake {
          const textiles = textileSource?.record();
          const readers: ((
            seconds: number,
            performers: ReadonlyMap<string, IAutoMoviePerformanceReader.ISubject>,
          ) => SceneTrack.IPlacement[])[] =
            objects.map(propReader(ready, sample));
          const lastFrame: number = AutoMovieRenderFrameGrid.last(duration, fps);
          const time = (frame: number): number => AutoMovieRenderFrameGrid.time(frame, duration, fps);
          // Bind every display, textile and reader before timing the first frame.
          let prepared: number = timed ? performance.now() : 0;
          if (primary) enter?.("recording");
          sampling = true;
          const { orders, packed, packedMs, end } = SceneTrack.record(
            lastFrame + 1,
            (_frame: number, seconds: number): SceneTrack.IPlacement[][] => {
              const frameSample = ready.performance.read({ filmSecond: seconds });
              for (const warning of frameSample.warnings ?? [])
                sample(PlaygroundConstraintRefusal.sampled(warning, "performance", seconds, ORIGIN));
              if (!frameSample.success) {
                for (const error of frameSample.errors)
                  sample(PlaygroundConstraintRefusal.sampled(error, "performance", seconds, ORIGIN));
                throw new Error(frameSample.errors.map((error) => error.reason).join("\n"));
              }
              textiles?.sample(seconds, frameSample.value.effects);
              if (oceans.size > 0) waterTimes.push(seconds);
              const figurePlacements: SceneTrack.IPlacement[][] = resolveFigures(
                frameSample.value.performers,
                seconds,
              );
              const sampledPerformers: ReadonlyMap<string, IAutoMoviePerformanceReader.ISubject> =
                new Map(frameSample.value.performers.map((performer) => [performer.id, performer]));
              return [
                ...figurePlacements,
                ...readers.map((read) => read(seconds, sampledPerformers)),
              ];
            },
            { subjects, time },
            figureOrders,
            timed,
          );
          if (!packed.success) found.push(...packed.errors);
          if (packed.value === null || (!preview && !packed.success)) return refuse(found, warned, samples);
          const { frames: count, values } = packed.value;
          if (!packed.success && waterTimes.length !== 0) waterTimes.length = count;
          const water: ITake.IWater[] = [];
          let ocean: number = 0;
          for (const { law, object, surface } of oceans.values()) {
            const model = ready.models.get(object.subject);
            if (model === undefined) continue;
            let preparedWater: PreparedWater | undefined = waterLaws[ocean];
            if (preparedWater === undefined) {
              const waterStart: number = timed ? performance.now() : 0;
              preparedWater = playgroundWaterLaw(law, object, duration, undefined, surface, model);
              waterLaws[ocean] = preparedWater;
              if (timed) prepared += performance.now() - waterStart;
            }
            ++ocean;
            warned.push(...(preparedWater.warnings ?? []));
            if (!preparedWater.success) {
              found.push(...preparedWater.errors);
              if (!preview) return refuse(found, warned, samples);
            }
            if (preparedWater.value === null) continue;
            const sampledWater = preparedWater.value(waterTimes);
            warned.push(...(sampledWater.warnings ?? []));
            if (!sampledWater.success) {
              found.push(...sampledWater.errors);
              if (!preview) return refuse(found, warned, samples);
            }
            water.push(sampledWater.value);
          }
          if (!preview && sampleErrors.length > 0) return refuse(found, warned, samples);
          const sampled: number = timed ? performance.now() : 0;
          if (primary) enter?.("assembly");
          // Only the fitted costume pieces need their wearer's measure on the client.
          const fitted: Set<string> = new Set(
            objects.filter(SceneArchetype.fits).map(({ worn }) => worn.subject),
          );
          const figures: ITake.IFigure[] = ready.figures.map(
            (figure: PlaygroundPerformance.IFigure): ITake.IFigure => ({
              subject: figure.subject,
              body: figure.body,
              // Clone bind bones so callers mutating one figure never mutate its twin or cached bind.
              bones: structuredClone([...figure.bones!]),
              ...(fitted.has(figure.subject) && figure.measure !== undefined
                ? { measure: figure.measure }
                : {}),
            }),
          );
          const take: ITake = {
            duration: end,
            track: {
              fps, frames: count, duration: end, orders, values, figures,
              ...(attachments.length === 0 ? {} : { attachments }),
            },
            reflection: [...AutoMovieHumanCanonicalBody.REFLECTION],
            figures,
            props,
            ...(water.length === 0 ? {} : { water }),
            ...(textiles === undefined ? {} : { textiles: packed.success ? textiles.tracks
              : textiles.tracks.map((track) => ({ ...track, frames: track.frames.slice(0, count) })) }),
            timeline: timeline(ready.performance, ready.figures, packed.success ? undefined : end),
            ...(warned.length === 0 && sampleWarnings.length === 0
              ? {} : { warnings: [...warned, ...sampleWarnings] }),
          };
          if (timed)
            observe!(
              ready.performance,
              prepared - started,
              sampled - prepared - packedMs,
              performance.now() - sampled + packedMs,
            );
          if (found.length !== 0 || sampleErrors.length !== 0)
            return { ...refuse(found, warned, samples), value: take };
          if (primary) retain?.(ready.performance, warned.slice(0, preparationWarnings));
          return take;
        }
      };
    } catch (error) {
      return settle(failed(error, "preparing the human take", errors, warnings, replay()));
    }
  }

  /** Join a thrown failure to the findings its recording had already made. */
  function failed(
    error: unknown,
    operation: string,
    found: readonly IAutoMovieError[],
    warned: readonly IAutoMovieError[],
    samples: ISampleFindings,
  ): IRefusedTake {
    const failure = refusal(error, operation);
    const prior = found.length === 0 && samples.errors.length === 0
      ? undefined
      : playgroundRefusal([...found, ...samples.errors], [...warned, ...samples.warnings]);
    const findings = [...warned, ...samples.warnings, ...(failure.warnings ?? [])];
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

  /**
   * Record a prop's world frame and the local frames of its moving parts.
   * A ride can pose links independently of the last written joint values.
   */
  function propReader(
    { performance, models, trajectories }: PlaygroundPerformance.IBuilt,
    observe: PlaygroundConstraintRefusal.ObserveSample,
  ): (
    object: IPlaygroundComposition.IObject,
  ) => (
    seconds: number,
    performers: ReadonlyMap<string, IAutoMoviePerformanceReader.ISubject>,
  ) => SceneTrack.IPlacement[] {
    return (object: IPlaygroundComposition.IObject) => {
      const subject: string = object.subject;
      const ORIGIN = { x: 0, y: 0, z: 0 } as const;
      const ride: playgroundVehicleTrajectory.ITrajectory | undefined = trajectories.get(subject);
      const isPerformer: boolean = ride?.movement !== undefined;
      const poseAt: playgroundVehicleTrajectory.ITrajectory["model"] | undefined =
        ride?.linkParts === undefined ? undefined : ride.model;
      const propAt = (filmSecond: number): IAutoMovieRigidTransform => {
        const res = performance.prop(subject, { filmSecond });
        for (const warning of res.warnings ?? [])
          observe(PlaygroundConstraintRefusal.sampled(warning, subject, filmSecond, ORIGIN));
        if (!res.success) {
          for (const error of res.errors)
            observe(PlaygroundConstraintRefusal.sampled(error, subject, filmSecond, ORIGIN));
          throw new Error(res.errors.map((error) => error.reason).join("\n"));
        }
        return res.value;
      };
      const propStateAt = (filmSecond: number): Record<string, number> => {
        const res = performance.propPose(subject, { filmSecond });
        for (const warning of res.warnings ?? [])
          observe(PlaygroundConstraintRefusal.sampled(warning, subject, filmSecond, ORIGIN));
        if (!res.success) {
          for (const error of res.errors)
            observe(PlaygroundConstraintRefusal.sampled(error, subject, filmSecond, ORIGIN));
          throw new Error(res.errors.map((error) => error.reason).join("\n"));
        }
        const travels: Record<string, number> = {};
        for (const [key, value] of Object.entries(res.value.travels))
          if (value !== undefined) travels[key] = value;
        return travels;
      };
      const performerTravels = (
        performer: IAutoMoviePerformanceReader.ISubject | undefined,
      ): Record<string, number> => {
        if (performer === undefined || poseAt !== undefined) return {};
        const travels: Record<string, number> = {};
        for (const { joint, value } of performer.travel) travels[joint] = value;
        return travels;
      };
      const sameState = (
        a: Readonly<Record<string, number>> | undefined,
        b: Readonly<Record<string, number>>,
      ): boolean => {
        if (a === undefined) return false;
        const keys = Object.keys(b);
        if (Object.keys(a).length !== keys.length) return false;
        for (const key of keys) if (!Object.is(a[key], b[key])) return false;
        return true;
      };
      const sourceModel: SceneArchetype.Model | null = models.get(subject) ?? null;
      const driven: boolean = isPerformer
        ? poseAt === undefined && sourceModel !== null &&
          sourceModel.affordances.some((affordance) => (affordance.parts?.length ?? 0) > 0)
        : Object.keys(propStateAt(performance.interval.start)).length !== 0;
      const model: SceneArchetype.Model | null = driven || poseAt !== undefined
        ? sourceModel
        : null;
      const moving: Set<string> = new Set(ride?.linkParts);
      if (driven && model !== null)
        for (const affordance of model.affordances)
          for (const id of affordance.parts ?? []) moving.add(id);
      let previous: Readonly<Record<string, number>> | undefined;
      let parts: SceneTrack.IPlacement[] = [];
      return (
        seconds: number,
        performers: ReadonlyMap<string, IAutoMoviePerformanceReader.ISubject>,
      ): SceneTrack.IPlacement[] => {
        const sampledPerformer: IAutoMoviePerformanceReader.ISubject | undefined =
          isPerformer ? performers.get(subject) : undefined;
        if (isPerformer && sampledPerformer === undefined) {
          const message = `Missing sampled performer transform for ${subject} at ${seconds} s.`;
          observe(PlaygroundConstraintRefusal.sampled(
            PlaygroundConstraintRefusal.finding(
              subject, "performers", subject, message, "Include the moving subject in the prepared performance.",
            ),
            subject, seconds, ORIGIN,
          ));
          throw new Error(message);
        }
        const frame: IAutoMovieRigidTransform =
          sampledPerformer !== undefined ? sampledPerformer.root : propAt(seconds);
        if (model !== null && moving.size !== 0) {
          const state: Record<string, number> =
            sampledPerformer !== undefined ? performerTravels(sampledPerformer) : propStateAt(seconds);
          if (poseAt !== undefined || !sameState(previous, state)) {
            const sampled: IAutoMovieResult<SceneArchetype.Model, IAutoMovieError, null> | undefined =
              poseAt !== undefined || Object.keys(state).length === 0 ? undefined : prepareGalleryModel.pose(model, state);
            if (sampled !== undefined) {
              for (const warning of sampled.warnings ?? [])
                observe(PlaygroundConstraintRefusal.sampled(warning, subject, seconds, frame.position));
              if (!sampled.success)
                for (const error of sampled.errors)
                  observe(PlaygroundConstraintRefusal.sampled(error, subject, seconds, frame.position));
            }
            const posed: SceneArchetype.Model = poseAt?.(seconds, state) ?? sampled?.value ?? model;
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
            previous = poseAt === undefined ? state : undefined;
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
   * Requests shapes and mass on demand and inspects the whole film through the
   * compiler's `humanVerdicts` query.
   *
   * @param composition The composition, built with audit demand unless it matches the last retained reader.
   * @returns The report and findings. A refused preparation can retain the
   *   report for its admitted performers.
   */
  export function verdicts(
    composition: IPlaygroundComposition,
  ): IAutoMovieResult<IPlaygroundVerdicts, IAutoMovieError, IPlaygroundVerdicts | null> {
    const key: string = JSON.stringify(composition);
    if (last?.key !== key) {
      last = null;
      const people: string[] = composition.performers
        .filter(({ body }) => PlaygroundBodies.has(body))
        .map(({ subject }) => subject);
      const prepared = PlaygroundPerformance.prepare(
        composition,
        undefined,
        undefined,
        false,
        { keypoints: people, shapes: people, mass: people },
      );
      if (!prepared.success && prepared.value === null)
        return { ...prepared, value: null };
      if (prepared.value === null)
        return { success: false, value: null, errors: [], warnings: prepared.warnings };
      const performance: IAutoMoviePerformanceReader = prepared.value.performance;
      if (!prepared.success && prepared.value.figures.length === 0)
        return { ...prepared, value: null };
      last = {
        key,
        result: prepared.success
          ? { success: true, value: performance, warnings: prepared.warnings }
          : { success: false, value: performance, errors: prepared.errors, warnings: prepared.warnings },
      };
    }
    const prepared: IRetainedPerformance["result"] = last.result;
    const compiler = new AutoMovieCompiler();
    let audited: ReturnType<AutoMovieCompiler["motion"]["humanVerdicts"]>;
    try {
      audited = compiler.motion.humanVerdicts(
        prepared.value,
        { numerator: FILM_FPS, denominator: 1 },
      );
    } finally {
      compiler.close();
    }
    const warnings: readonly IAutoMovieError[] = [
      ...(prepared.warnings ?? []),
      ...(audited.warnings ?? []),
    ];
    if (!audited.success) {
      const errors: readonly IAutoMovieError[] = prepared.success
        ? audited.errors
        : [...prepared.errors, ...audited.errors];
      return { success: false, value: null, errors, ...(warnings.length === 0 ? {} : { warnings }) };
    }
    const report: IAutoMovieMotionHumanVerdicts.IReport = audited.value;
    const errors: readonly IAutoMovieError[] = prepared.success
      ? report.errors ?? []
      : [...prepared.errors, ...(report.errors ?? [])];
    const value: IPlaygroundVerdicts = {
      clean: report.clean && errors.length === 0,
      text: !prepared.success && report.clean
        ? "Physical bounds read for the admitted performers."
        : describeHumanVerdicts(report),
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
    return errors.length === 0
      ? { success: true, value, ...(warnings.length === 0 ? {} : { warnings }) }
      : { success: false, value, errors, ...(warnings.length === 0 ? {} : { warnings }) };
  }

  /** Convert a failed preparation or structural exception to an editor refusal. */
  function refusal(error: unknown, operation: string): IPlaygroundRefusal {
    if (ArchetypeRegistry.isArchetypeError(error)) return playgroundRefusal([error]);
    return {
      kind: "error",
      message: describeThrown(error, operation),
      performer: "",
      act: "",
      instance: 0,
      axis: "",
      value: null,
      feasible: null,
      alternatives: [],
      fix: "",
      ...(error instanceof Error && error.stack !== undefined
        ? { stack: error.stack }
        : {}),
    };
  }

  /**
   * The placed actions of every performer, with each action's named instants
   * inside its span.
   */
  function timeline(
    performance: IAutoMoviePerformanceReader,
    figures: readonly PlaygroundPerformance.IFigure[],
    end?: number,
  ): IPlaygroundTimeline {
    function span(
      action: IAutoMoviePerformanceReader.IAction,
    ): IPlaygroundTimeline.ISpan {
      return {
        name: action.program,
        id: action.action,
        from: action.entry,
        to: end === undefined ? action.interval.end : Math.min(action.interval.end, end),
        overlay: action.overlay !== null,
        events: action.events
          .map(
            (event): IPlaygroundTimeline.IEvent => ({
              name: event.name,
              seconds: event.filmSecond,
            }),
          )
          .filter(
            (event: IPlaygroundTimeline.IEvent): boolean =>
              event.seconds >= action.entry - 1e-9 &&
              event.seconds <= action.interval.end + 1e-9 &&
              (end === undefined || event.seconds <= end),
          ),
      };
    }

    return {
      duration: end ?? performance.interval.end,
      tracks: figures.map(
        (
          performer: PlaygroundPerformance.IFigure,
        ): IPlaygroundTimeline.ITrack => ({
          subject: performer.subject,
          spans: performance.actions
            .filter((action) => action.performer === performer.subject)
            .map(span)
            .filter(({ from }) => end === undefined || from <= end),
        }),
      ),
    };
  }

  /** A recording's first occurrence of each sampled finding, and its observer. */
  interface ISampleFindings {
    errors: IAutoMovieError[];
    warnings: IAutoMovieError[];
    observe: PlaygroundConstraintRefusal.ObserveSample;
  }

  /** An ocean's law, prepared once for every recording. */
  type PreparedWater = ReturnType<typeof playgroundWaterLaw>;
  interface IRetainedPerformance {
    key: string;
    result: IAutoMovieResult<IAutoMoviePerformanceReader, IAutoMovieError>;
  }
}
