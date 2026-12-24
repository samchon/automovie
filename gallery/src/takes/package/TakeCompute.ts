import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieHumanCanonicalBody } from "@automovie/human";
import type {
  IAutoMovieError,
  IAutoMovieModelPart,
  IAutoMovieMotionHumanVerdicts,
  IAutoMoviePerformanceReader,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieRenderFrameGrid } from "@automovie/render";

import { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";
import { prepareGalleryModel } from "../../archetypes/prepareGalleryModel";
import { performerModel } from "../../playground/package/performerModel";
import { PlaygroundConstraintRefusal } from "../../playground/package/PlaygroundConstraintRefusal";
import { playgroundEntityPlan } from "../../playground/package/playgroundEntityPlan";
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
import { describeThrown as describe } from "./describeThrown";
import { findThrown } from "./findThrown";
import { holdPlacements } from "./holdPlacements";
import { prepareTakeAttachments } from "./prepareTakeAttachments";
import { prepareTakeFaces } from "./prepareTakeFaces";
import { prepareTakeFigurePlacementViews } from "./prepareTakeFigurePlacementViews";
import { prepareTakePlants } from "./prepareTakePlants";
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
     * @returns The take, or what is wrong with it beside what can be drawn.
     */
    record(fps: number): ITake | IFlawed;
  }

  /**
   * What is wrong with a composition, found while planning it or posing a
   * frame, with the take that is drawn all the same.
   */
  export interface IFlawed extends IPlaygroundRefusal {
    /** The drawn take, whose `errors` are these, or null when nothing can be drawn. */
    take: ITake | null;
  }

  /** One rate's recording of a prepared composition. */
  type Recorder = (fps: number) => ITake | IFlawed;

  /** Compute one request, keeping what is wrong with a take apart from exceptions. */
  export function answer(request: ITakeRequest): ITakeResponse {
    try {
      if (request.kind === "verdicts")
        return { kind: "verdicts", verdicts: verdicts(request.composition) };
      const made: ITake | IFlawed = take(request.composition, request.fps);
      if ("track" in made) return { kind: "take", take: made };
      const { take: value, ...wrong } = made;
      return { kind: "refusal", refusal: wrong, value };
    } catch (error) {
      return {
        kind: "error",
        message: describeThrown(error, `handling the ${request.kind} request`),
      };
    }
  }

  /** Describe a thrown value with the operation that received it. */
  export function describeThrown(error: unknown, operation: string): string {
    return describe(error, operation);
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
   * @param enter Observe stage transitions even when the take is flawed.
   * @param demand Optional reader observations requested alongside playback.
   * @returns The take, or what is wrong with it beside what can be drawn.
   */
  export function take(
    composition: IPlaygroundComposition,
    fps: number,
    observe?: Observe,
    retain?: Retain,
    enter?: Enter,
    demand?: IAutoMoviePerformanceReader.IRequest,
    compiler?: AutoMovieCompiler,
  ): ITake | IFlawed {
    return prepare(composition, observe, retain, enter, demand, compiler).record(fps);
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
   * @param compiler Optional compiler session to reuse during preparation.
   * @returns The prepared composition.
   */
  export function prepare(
    composition: IPlaygroundComposition,
    observe?: Observe,
    retain?: Retain,
    enter?: Enter,
    demand?: IAutoMoviePerformanceReader.IRequest,
    compiler?: AutoMovieCompiler,
  ): IPrepared {
    return { record: compute(composition, observe, retain, enter, demand, compiler) };
  }

  /**
   * Prepare one film. What cannot be planned, read or posed is left out or held
   * where it was read last, with its finding, so the rest is always drawn.
   */
  function compute(
    composition: IPlaygroundComposition,
    observe?: Observe,
    retain?: Retain,
    enter?: Enter,
    demand?: IAutoMoviePerformanceReader.IRequest,
    compiler?: AutoMovieCompiler,
  ): Recorder {
    enter?.("preparation");
    if (composition.entityMotion !== undefined) {
      const failure = (error: unknown): IFlawed =>
        ({ ...refusal(error, "preparing or sampling the entity take"), take: null });
      let entity: ReturnType<typeof takeEntityMotion>;
      try {
        entity = takeEntityMotion(
          composition,
          composition.entityMotion,
          PROP,
          observe === undefined
            ? undefined
            : (prepared, sampled, packed): void => observe(undefined, prepared, sampled, packed),
          enter,
          compiler,
        );
      } catch (error: unknown) {
        return (): IFlawed => failure(error);
      }
      return (fps: number): ITake | IFlawed => {
        try {
          const recorded = entity.record(fps);
          return recorded.success
            ? recorded.value
            : { ...playgroundRefusal(recorded.errors, recorded.warnings), take: recorded.value };
        } catch (error: unknown) {
          return failure(error);
        }
      };
    }
    // A law may fail while a frame is posed as well as while the chain is
    // planned; both are findings of the composition.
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
    const flaw = (
      found: readonly IAutoMovieError[],
      warned: readonly IAutoMovieError[],
      samples: ISampleFindings,
      drawn: ITake | null = null,
    ): IFlawed => ({
      ...playgroundRefusal([...found, ...samples.errors], [...warned, ...samples.warnings]),
      take: drawn,
    });
    const settle = (value: IFlawed): Recorder => (): IFlawed => value;
    try {
      const prepOwned: boolean = compiler === undefined;
      const prepCompiler: AutoMovieCompiler = compiler ?? new AutoMovieCompiler();
      // Resolving a face reads its arguments alone, so it outlives an owned session.
      const { expression } = prepCompiler.motion.author;
      let oceans: ReadonlyMap<string, playgroundWaterLaw.IPlacedOcean>;
      let result: ReturnType<typeof PlaygroundPerformance.prepare>;
      try {
        const waterSetup = playgroundWaterLaw.oceans(composition, prepCompiler);
        warnings.push(...(waterSetup.warnings ?? []));
        if (!waterSetup.success) errors.push(...waterSetup.errors);
        oceans = waterSetup.value;
        result = PlaygroundPerformance.prepare(
          composition,
          oceans,
          sample,
          true,
          demand,
          prepCompiler,
        );
      } finally {
        if (prepOwned) prepCompiler.close();
      }
      warnings.push(...(result.warnings ?? []));
      const preparationWarnings: number = warnings.length;
      if (!result.success) errors.push(...result.errors);
      const built = result.value;
      if (built === null) return settle(flaw(errors, warnings, replay()));
      const ready: PlaygroundPerformance.IBuilt = built;
      // A figure without its bind has the finding of the product that lacks it.
      const drawn: (PlaygroundPerformance.IFigure & Required<Pick<PlaygroundPerformance.IFigure, "bones">>)[] =
        ready.figures.flatMap((figure) => figure.bones === undefined ? [] : [{ ...figure, bones: figure.bones }]);
      const duration: number = ready.performance.interval.end;
      const objects: IPlaygroundComposition.IObject[] = (composition.objects ?? []).filter(
        (object: IPlaygroundComposition.IObject): boolean => ready.models.has(object.subject),
      );
      const textileSetup = ready.textiles === undefined
        ? undefined
        : prepareTakeTextiles(ready, objects, composition.garments ?? []);
      for (const finding of textileSetup?.warnings ?? [])
        if (!warnings.includes(finding)) warnings.push(finding);
      if (textileSetup !== undefined && !textileSetup.success)
        for (const finding of textileSetup.errors)
          if (!errors.includes(finding)) errors.push(finding);
      const textileSource = textileSetup?.value;
      if (errors.length > 0 && objects.length === 0 && drawn.length === 0)
        return settle(flaw(errors, warnings, replay()));
      const props = objects.map(({ subject }) => subject);
      const subjects = [...drawn.map(({ subject }) => subject), ...props];
      const figureOrders: string[][] = drawn.map(({ bones }): string[] => bones.map(({ bone }) => bone));
      const resolveFigures = prepareTakeFigurePlacementViews(drawn);
      // Custody spans are read once per preparation, independent of any rate.
      let attachments: SceneTrack.IAttachment[] = [];
      try {
        const spans = prepareTakeAttachments(ready.performance, drawn, props);
        if (!spans.success) errors.push(...spans.errors);
        attachments = spans.value;
      } catch (error: unknown) {
        errors.push(findThrown(error, "composition", "performance.custody"));
      }
      // The first recording that reaches an ocean prepares its law; a later
      // recording samples the same prepared law at its own frame times.
      const waterLaws: PreparedWater[] = [];
      let recorded: number = 0;
      const ORIGIN = { x: 0, y: 0, z: 0 } as const;
      return (fps: number): ITake | IFlawed => {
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
        function record(): ITake | IFlawed {
          const textiles = textileSource?.record();
          const faces: prepareTakeFaces.IRecorder = prepareTakeFaces(expression, drawn);
          const readers: ((
            seconds: number,
            performers: ReadonlyMap<string, IAutoMoviePerformanceReader.ISubject>,
          ) => SceneTrack.IPlacement[])[] =
            objects.map((object) => {
              const rest: IAutoMovieRigidTransform = playgroundEntityPlan.placement(object);
              if (ready.still.has(object.subject)) return () => [{ bone: PROP, ...rest }];
              return holdPlacements(
                propReader(ready, sample)(object),
                () => [{ bone: PROP, ...rest }],
                (error, seconds) => sample(PlaygroundConstraintRefusal.sampled(
                  findThrown(error, object.subject, "prop"), object.subject, seconds, rest.position,
                )),
              );
            });
          const lastFrame: number = AutoMovieRenderFrameGrid.last(duration, fps);
          const time = (frame: number): number => AutoMovieRenderFrameGrid.time(frame, duration, fps);
          // Bind every display, textile and reader before timing the first frame.
          const sampledPerformers: Map<string, IAutoMoviePerformanceReader.ISubject> = new Map();
          const combinedRow: (readonly SceneTrack.IPlacement[])[] =
            readers.length === 0
              ? []
              : new Array<readonly SceneTrack.IPlacement[]>(
                  drawn.length + readers.length,
                );
          let prepared: number = timed ? performance.now() : 0;
          if (primary) enter?.("recording");
          sampling = true;
          const frame = (seconds: number): readonly (readonly SceneTrack.IPlacement[])[] | null => {
            const frameSample = ready.performance.read({ filmSecond: seconds });
            for (const warning of frameSample.warnings ?? [])
              sample(PlaygroundConstraintRefusal.sampled(warning, "performance", seconds, ORIGIN));
            if (!frameSample.success) {
              for (const error of frameSample.errors)
                sample(PlaygroundConstraintRefusal.sampled(error, "performance", seconds, ORIGIN));
              return null;
            }
            textiles?.sample(seconds, frameSample.value.effects);
            faces.sample(frameSample.value.performers);
            if (oceans.size > 0) waterTimes.push(seconds);
            const figurePlacements: readonly (readonly SceneTrack.IPlacement[])[] =
              resolveFigures(frameSample.value.performers, seconds);
            if (readers.length === 0) return figurePlacements;
            sampledPerformers.clear();
            const perfList = frameSample.value.performers;
            for (let i: number = 0; i < perfList.length; ++i) {
              const performer = perfList[i]!;
              sampledPerformers.set(performer.id, performer);
            }
            for (let i: number = 0; i < figurePlacements.length; ++i)
              combinedRow[i] = figurePlacements[i]!;
            for (let i: number = 0; i < readers.length; ++i)
              combinedRow[figurePlacements.length + i] = readers[i]!(seconds, sampledPerformers);
            return combinedRow;
          };
          // A frame that cannot be read ends the film at the frame before it.
          const read = (seconds: number): readonly (readonly SceneTrack.IPlacement[])[] | null => {
            try {
              return frame(seconds);
            } catch (error: unknown) {
              sample(PlaygroundConstraintRefusal.sampled(
                findThrown(error, "composition", "performance"), "performance", seconds, ORIGIN,
              ));
              return null;
            }
          };
          const { orders, packed, packedMs, end } = SceneTrack.record(
            lastFrame + 1,
            (_frame: number, seconds: number) => read(seconds),
            { subjects, time },
            figureOrders,
            timed,
          );
          if (!packed.success) found.push(...packed.errors);
          if (packed.value === null) return flaw(found, warned, samples);
          const { frames: count, values } = packed.value;
          if (!packed.success && waterTimes.length !== 0) waterTimes.length = count;
          const water: ITake.IWater[] = [];
          let ocean: number = 0;
          let ownedWaterCompiler: AutoMovieCompiler | undefined;
          try {
            for (const { law, object, surface } of oceans.values()) {
              const model = ready.models.get(object.subject);
              if (model === undefined) continue;
              let preparedWater: PreparedWater | undefined = waterLaws[ocean];
              if (preparedWater === undefined) {
                const waterStart: number = timed ? performance.now() : 0;
                const waterSession: AutoMovieCompiler =
                  compiler ?? (ownedWaterCompiler ??= new AutoMovieCompiler());
                preparedWater = playgroundWaterLaw(law, object, duration, undefined, surface, model, waterSession);
                waterLaws[ocean] = preparedWater;
                if (timed) prepared += performance.now() - waterStart;
              }
              ++ocean;
              warned.push(...(preparedWater.warnings ?? []));
              if (!preparedWater.success) found.push(...preparedWater.errors);
              if (preparedWater.value === null) continue;
              const sampledWater = preparedWater.value(waterTimes);
              warned.push(...(sampledWater.warnings ?? []));
              if (!sampledWater.success) found.push(...sampledWater.errors);
              water.push(sampledWater.value);
            }
          } finally {
            ownedWaterCompiler?.close();
          }
          const sampled: number = timed ? performance.now() : 0;
          if (primary) enter?.("assembly");
          // Only the fitted costume pieces need their wearer's measure on the client.
          const fitted: Set<string> = new Set(
            objects.filter(SceneArchetype.fits).map(({ worn }) => worn.subject),
          );
          const plants = prepareTakePlants(
            ready.performance.contacts, subjects, drawn.length,
            { orders, values, frames: count, attachments }, time,
          );
          const figures: ITake.IFigure[] = drawn.map(
            (figure): ITake.IFigure => ({
              subject: figure.subject,
              body: figure.body,
              ...(plants.has(figure.subject) ? { plants: plants.get(figure.subject)! } : {}),
              // Clone bind bones so callers mutating one figure never mutate its twin or cached bind.
              bones: structuredClone([...figure.bones]),
              // The polygon placements come in the frame that `reflection` turns back.
              reflected: true,
              ...(fitted.has(figure.subject) && figure.measure !== undefined
                ? { measure: figure.measure }
                : {}),
            }),
          );
          const wrong: readonly IAutoMovieError[] = [...found, ...sampleErrors];
          const take: ITake = {
            duration: end,
            track: {
              fps, frames: count, duration: end, orders, values, figures,
              ...(attachments.length === 0 ? {} : { attachments }),
            },
            reflection: [...AutoMovieHumanCanonicalBody.REFLECTION],
            figures,
            ...(figures.length === 0 ? {} : { faces: packed.success ? faces.tracks
              : faces.tracks.map((face) => ({ ...face, frames: face.frames.slice(0, count) })) }),
            props,
            ...(water.length === 0 ? {} : { water }),
            ...(textiles === undefined ? {} : { textiles: packed.success ? textiles.tracks
              : textiles.tracks.map((track) => ({ ...track, frames: track.frames.slice(0, count) })) }),
            timeline: timeline(ready.performance, drawn, packed.success ? undefined : end),
            ...(wrong.length === 0 ? {} : { errors: wrong }),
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
          if (wrong.length !== 0) return flaw(found, warned, samples, take);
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
  ): IFlawed {
    const failure = refusal(error, operation);
    const prior = found.length === 0 && samples.errors.length === 0
      ? undefined
      : playgroundRefusal([...found, ...samples.errors], [...warned, ...samples.warnings]);
    const findings = [...warned, ...samples.warnings, ...(failure.warnings ?? [])];
    return {
      ...(prior === undefined ? failure : {
        ...prior,
        message: `${prior.message}\n${failure.message}`,
        errors: [...(prior.errors ?? []), ...(failure.errors ?? [])],
      }),
      ...(findings.length === 0 ? {} : { warnings: findings }),
      take: null,
    };
  }

  /**
   * Record a prop's world frame and the local frames of its moving parts.
   * A ride can pose links independently of the last written joint values. A
   * second at which the prop cannot be read gives its findings and null.
   */
  function propReader(
    { performance, models, trajectories }: PlaygroundPerformance.IBuilt,
    observe: PlaygroundConstraintRefusal.ObserveSample,
  ): (
    object: IPlaygroundComposition.IObject,
  ) => (
    seconds: number,
    performers: ReadonlyMap<string, IAutoMoviePerformanceReader.ISubject>,
  ) => SceneTrack.IPlacement[] | null {
    return (object: IPlaygroundComposition.IObject) => {
      const subject: string = object.subject;
      const ORIGIN = { x: 0, y: 0, z: 0 } as const;
      /** Hand on what a read found, and its value unless it failed. */
      const heard = <T>(
        result: IAutoMovieResult<T, IAutoMovieError, T | null>,
        filmSecond: number,
        point: IAutoMovieVector3,
      ): T | null => {
        for (const warning of result.warnings ?? [])
          observe(PlaygroundConstraintRefusal.sampled(warning, subject, filmSecond, point));
        if (!result.success)
          for (const error of result.errors)
            observe(PlaygroundConstraintRefusal.sampled(error, subject, filmSecond, point));
        return result.value;
      };
      const IDENTITY_ROTATION = { x: 0, y: 0, z: 0, w: 1 } as const;
      const EMPTY_TRAVELS: Record<string, number> = {};
      const ride: playgroundVehicleTrajectory.ITrajectory | undefined = trajectories.get(subject);
      const isPerformer: boolean = ride?.movement !== undefined;
      const poseAt: playgroundVehicleTrajectory.ITrajectory["model"] | undefined =
        ride?.linkParts === undefined ? undefined : ride.model;
      const propStateAt = (filmSecond: number): { travels: Record<string, number> | null } | null => {
        const read = heard(performance.propPose(subject, { filmSecond }), filmSecond, ORIGIN);
        if (read === null) return null;
        const source = read.travels;
        let travels: Record<string, number> | null = null;
        for (const key in source) {
          const value = source[key];
          if (value !== undefined) {
            travels ??= {};
            travels[key] = value;
          }
        }
        return { travels };
      };
      const performerTravels = (
        performer: IAutoMoviePerformanceReader.ISubject | undefined,
      ): Record<string, number> | null => {
        if (performer === undefined || poseAt !== undefined || performer.travel.length === 0)
          return null;
        const travels: Record<string, number> = {};
        const list = performer.travel;
        for (let i: number = 0; i < list.length; ++i) {
          const entry = list[i]!;
          travels[entry.joint] = entry.value;
        }
        return travels;
      };
      const sourceModel: SceneArchetype.Model | null = models.get(subject) ?? null;
      const moving: Set<string> = new Set(ride?.linkParts);
      if (poseAt === undefined && sourceModel !== null)
        for (const affordance of sourceModel.affordances)
          for (const id of affordance.parts ?? []) moving.add(id);
      const model: SceneArchetype.Model | null = moving.size !== 0 ? sourceModel : null;
      return (
        seconds: number,
        performers: ReadonlyMap<string, IAutoMoviePerformanceReader.ISubject>,
      ): SceneTrack.IPlacement[] | null => {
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
          return null;
        }
        const frame: IAutoMovieRigidTransform | null = sampledPerformer !== undefined
          ? sampledPerformer.root
          : heard(performance.prop(subject, { filmSecond: seconds }), seconds, ORIGIN);
        if (frame === null) return null;
        const out: SceneTrack.IPlacement[] = [
          {
            bone: PROP,
            position: frame.position,
            rotation: frame.rotation,
          },
        ];
        if (model !== null && moving.size !== 0) {
          const read: { travels: Record<string, number> | null } | null = sampledPerformer !== undefined
            ? { travels: performerTravels(sampledPerformer) }
            : propStateAt(seconds);
          if (read === null) return null;
          const state: Record<string, number> | null = read.travels;
          let posed: SceneArchetype.Model;
          if (poseAt !== undefined) {
            posed = poseAt(seconds, state ?? EMPTY_TRAVELS);
          } else if (state === null) {
            posed = model;
          } else {
            posed = heard(prepareGalleryModel.pose(model, state), seconds, frame.position)!;
          }
          const posedParts: readonly IAutoMovieModelPart[] = posed.parts;
          for (let i: number = 0; i < posedParts.length; ++i) {
            const part: IAutoMovieModelPart = posedParts[i]!;
            if (!moving.has(part.id)) continue;
            const transform: IAutoMovieModelPart["transform"] = part.transform;
            out.push({
              bone: SceneTrack.PROP_PART + part.id,
              position: transform?.translation ?? ORIGIN,
              rotation: transform?.rotation ?? IDENTITY_ROTATION,
            });
          }
        }
        return out;
      };
    };
  }

  /**
   * Read the physical verdicts for a composition.
   *
   * Requests shapes and mass on demand and inspects the whole film through the
   * compiler's `humanVerdicts` query.
   *
   * @param composition The composition, built with audit demand.
   * @returns The report and findings. A flawed preparation keeps the report of
   *   the performers it could prepare.
   */
  export function verdicts(
    composition: IPlaygroundComposition,
    compiler?: AutoMovieCompiler,
  ): IAutoMovieResult<IPlaygroundVerdicts, IAutoMovieError, IPlaygroundVerdicts | null> {
    const people: string[] = composition.performers
      .filter(({ body, subject }) => performerModel.human(body, subject) !== null)
      .map(({ subject }) => subject);
    const owned = compiler === undefined;
    const session = compiler ?? new AutoMovieCompiler();
    let built: ReturnType<typeof PlaygroundPerformance.prepare>;
    let audited: ReturnType<AutoMovieCompiler["motion"]["audit"]["humanVerdicts"]>;
    let prepared: IAutoMovieResult<IAutoMoviePerformanceReader, IAutoMovieError>;
    const sampledErrors: IAutoMovieError[] = [];
    const sampledWarnings: IAutoMovieError[] = [];
    let heard: { errors: number; warnings: number };
    try {
      const read: ReturnType<typeof PlaygroundPerformance.prepare> = PlaygroundPerformance.prepare(
        composition,
        undefined,
        PlaygroundConstraintRefusal.prepareSampleObserver(sampledErrors, sampledWarnings),
        false,
        { keypoints: people, shapes: people, mass: people },
        session,
      );
      const noted: readonly IAutoMovieError[] = [...(read.warnings ?? []), ...sampledWarnings];
      heard = { errors: sampledErrors.length, warnings: sampledWarnings.length };
      const wrong: readonly IAutoMovieError[] = [...(read.success ? [] : read.errors), ...sampledErrors];
      built = wrong.length === 0
        ? { ...read, warnings: noted }
        : { success: false, value: read.value, errors: wrong, warnings: noted };
      if (!built.success && built.value === null)
        return { ...built, value: null };
      if (built.value === null)
        return { success: false, value: null, errors: [], warnings: built.warnings };
      if (!built.success && built.value.figures.length === 0)
        return { ...built, value: null };
      prepared = built.success
        ? { success: true, value: built.value.performance, warnings: built.warnings }
        : { success: false, value: built.value.performance, errors: built.errors, warnings: built.warnings };
      audited = session.motion.audit.humanVerdicts(
        prepared.value,
        { numerator: FILM_FPS, denominator: 1 },
      );
    } finally {
      if (owned) session.close();
    }
    // The audit plays the film again, so the observer can have heard more since.
    const later: readonly IAutoMovieError[] = sampledErrors.slice(heard.errors);
    const warnings: readonly IAutoMovieError[] = [
      ...(prepared.warnings ?? []),
      ...sampledWarnings.slice(heard.warnings),
      ...(audited.warnings ?? []),
    ];
    if (!audited.success) {
      const errors: readonly IAutoMovieError[] = [
        ...(prepared.success ? [] : prepared.errors), ...later, ...audited.errors,
      ];
      return { success: false, value: null, errors, ...(warnings.length === 0 ? {} : { warnings }) };
    }
    const report: IAutoMovieMotionHumanVerdicts.IReport = audited.value;
    const errors: readonly IAutoMovieError[] = [
      ...(prepared.success ? [] : prepared.errors), ...later, ...(report.errors ?? []),
    ];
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
      message: describe(error, operation),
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
}
