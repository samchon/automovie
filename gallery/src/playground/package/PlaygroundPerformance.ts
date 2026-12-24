import type {
  IAutoMovieError,
  IAutoMovieMotionPerformance,
  IAutoMoviePerformanceReader,
  IAutoMovieBodyMeasure,
  IAutoMovieResult,
} from "@automovie/interface";
import { AutoMovieCompiler } from "@automovie/compiler";
import { playMovement } from "./playMovement";
import { playgroundEntityLaw } from "./playgroundEntityLaw";
import { playgroundFigureBones } from "./playgroundFigureBones";

import type { SceneArchetype } from "../../scenes/package/SceneArchetype";
import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";
import { PlaygroundBodies } from "./PlaygroundBodies";
import { PlaygroundChain } from "./PlaygroundChain";
import { PlaygroundObjects } from "./PlaygroundObjects";
import { PlaygroundConstraintRefusal } from "./PlaygroundConstraintRefusal";
import { playgroundObjectInstants } from "./playgroundObjectInstants";
import { playgroundTrousers } from "./playgroundTrousers";
import { playgroundWaterLaw } from "./playgroundWaterLaw";

/**
 * Builds the same performance for a composition in a scene and the playground.
 */
export namespace PlaygroundPerformance {
  /** One performer to draw. */
  export interface IFigure {
    /** The performer's subject id, which names the figure in the scene. */
    subject: string;

    /** The id of the performer's body among the site's bodies. */
    body: string;

    /** The admitted bind and its joints when a recording requests polygon placements. */
    bones?: ReturnType<typeof playgroundFigureBones>;
    measure?: IAutoMovieBodyMeasure;
  }

  /** A built performance and what drawing it needs. */
  export interface IBuilt {
    /** The performance. */
    performance: IAutoMoviePerformanceReader;
    source: IAutoMovieMotionPerformance;

    /** Each performer's body, in the composition's order. */
    figures: IFigure[];

    /** The models admitted when placing the props. */
    models: ReadonlyMap<string, SceneArchetype.Model>;

    /** Prepared rides shared by placement, contact and part tracks. */
    trajectories: PlaygroundObjects.IPrepared["trajectories"];

    /** The native soft domains admitted with the placed props. */
    textiles?: NonNullable<IAutoMovieMotionPerformance["props"]>;
  }

  /** Prepare a composition and expose the SDK's located result before sampling. */
  export function prepare(
    composition: IPlaygroundComposition,
    oceans?: ReadonlyMap<string, playgroundWaterLaw.IPlacedOcean>,
    observe?: PlaygroundConstraintRefusal.ObserveSample,
    polygon = false,
    demand?: IAutoMoviePerformanceReader.IRequest,
    compiler?: AutoMovieCompiler,
  ): IAutoMovieResult<IBuilt, IAutoMovieError, IBuilt | null> {
    const owned = compiler === undefined;
    const session = compiler ?? new AutoMovieCompiler();
    try {
      if (oceans !== undefined) return prepareWithWater(composition, oceans, observe, polygon, demand, session);
      const prepared = playgroundWaterLaw.oceans(composition, session);
      const performance = prepareWithWater(composition, prepared.value, observe, polygon, demand, session);
      const warnings = [...(prepared.warnings ?? []), ...(performance.warnings ?? [])];
      if (prepared.success) return { ...performance, warnings };
      return {
        success: false,
        value: performance.value,
        errors: [...prepared.errors, ...(performance.success ? [] : performance.errors)],
        warnings,
      };
    } finally {
      if (owned) session.close();
    }
  }

  /** Prepare actions after placing the admitted water fields. */
  function prepareWithWater(
    composition: IPlaygroundComposition,
    oceans: ReadonlyMap<string, playgroundWaterLaw.IPlacedOcean>,
    observe: PlaygroundConstraintRefusal.ObserveSample | undefined,
    polygon: boolean,
    demand: IAutoMoviePerformanceReader.IRequest | undefined,
    compiler: AutoMovieCompiler,
  ): IAutoMovieResult<IBuilt, IAutoMovieError, IBuilt | null> {
    const unavailable = new Set<string>();
    const errors: IAutoMovieError[] = [];
    for (const { subject, body } of composition.performers)
      if (!PlaygroundBodies.has(body)) {
        unavailable.add(subject);
        errors.push(PlaygroundConstraintRefusal.finding(
          subject, "performers.body", body,
          `No installed playground body is named ${body}.`,
          "Pick an installed playground body for this performer.",
        ));
      }
    const mutuals = composition.mutuals.filter(({ name, cast }) => {
      const absent = Object.values(cast).filter((subject) => unavailable.has(subject));
      if (absent.length !== 0)
        errors.push(PlaygroundConstraintRefusal.finding(
          absent[0]!, "cast", absent,
          `${name} is left out because ${absent.join(", ")} has no installed body.`,
          "Pick an installed playground body for this performer.",
        ));
      return absent.length === 0;
    });
    const result = prepareAtInstants(unavailable.size === 0 ? composition : {
      ...composition,
      performers: composition.performers.filter(({ subject }) => !unavailable.has(subject)),
      mutuals,
    }, oceans, observe, polygon, demand, compiler);
    if (errors.length === 0) return result;
    return {
      success: false,
      value: result.value,
      errors: [...errors, ...(result.success ? [] : result.errors)],
      ...(result.warnings === undefined ? {} : { warnings: result.warnings }),
    };
  }

  /** Finish cue-dependent placements before constructing the displayed performance. */
  function prepareAtInstants(
    composition: IPlaygroundComposition,
    oceans: ReadonlyMap<string, playgroundWaterLaw.IPlacedOcean>,
    observe: PlaygroundConstraintRefusal.ObserveSample | undefined,
    polygon: boolean,
    demand: IAutoMoviePerformanceReader.IRequest | undefined,
    compiler: AutoMovieCompiler,
  ): IAutoMovieResult<IBuilt, IAutoMovieError, IBuilt | null> {
    if (!playgroundObjectInstants.waiting(composition))
      return once(composition, oceans, compiler, observe, undefined, polygon, demand);
    const checked = playgroundObjectInstants.check(composition);
    let scene: IPlaygroundComposition = composition;
    const errors: IAutoMovieError[] = [...checked.errors];
    const warnings: IAutoMovieError[] = [];
    for (;;) {
      const probe = playgroundObjectInstants.held(scene, checked);
      if (probe === null) break;
      // The final build samples the same seconds again and reports what it finds.
      const held = once(probe, oceans, compiler, observe && ((): void => undefined), true);
      if (!held.success && !held.value) return {
        ...held, errors: [...errors, ...held.errors], warnings: [...warnings, ...(held.warnings ?? [])],
      };
      const placed = playgroundObjectInstants.placed(scene, held.value!.performance, checked.blocked);
      scene = placed.value.composition;
      warnings.push(...(placed.warnings ?? []));
      if (placed.success) break;
      if (!placed.value.awaitingAction || placed.value.resolved === 0) {
        errors.push(...placed.errors);
        break;
      }
    }
    const performed = once(
      playgroundObjectInstants.prefix(scene),
      oceans,
      compiler,
      observe,
      errors.length === 0 ? undefined : true,
      polygon,
      demand,
    );
    warnings.push(...(performed.warnings ?? []));
    return performed.success && errors.length === 0 ? { ...performed, warnings } : {
      success: false,
      value: performed.value,
      errors: [...errors, ...(performed.success ? [] : performed.errors)],
      warnings,
    };
  }

  /*
   * Build a composition whose objects wait on no unplaced instant, or hold
   * while they do.
   */
  function once(
    composition: IPlaygroundComposition,
    oceans: ReadonlyMap<string, playgroundWaterLaw.IPlacedOcean>,
    compiler: AutoMovieCompiler,
    observe?: PlaygroundConstraintRefusal.ObserveSample,
    hold?: true,
    polygon = false,
    demand?: IAutoMoviePerformanceReader.IRequest,
  ): IAutoMovieResult<IBuilt, IAutoMovieError, IBuilt | null> {
    const gaits: Record<string, IPlaygroundComposition.ICue[]> = {};
    const staged = PlaygroundObjects.props(
      composition.objects ?? [],
      composition.performers,
      gaits,
      oceans,
      observe,
      compiler,
    );
    const { models } = staged.value;
    const worn = garments(composition, compiler);
    const props = [...(staged.value.props ?? []), ...worn.value];
    const node = PlaygroundChain.build(composition, models, hold);
    const figures: IFigure[] = composition.performers.map(({ subject, body }) => ({ subject, body }));
    const performers: IAutoMovieMotionPerformance.IPerformer[] = composition.performers.map((person) => ({
      id: person.subject, location: playMovement.location, seed: composition.seed,
      source: {
        type: "spawn", subject: PlaygroundBodies.source(person.body, person.subject),
        frame: playgroundEntityLaw.placement(person),
      },
      profile: { proficiency: { type: "level", level: person.proficiency } },
      actions: node.value.get(person.subject)?.actions ?? [],
    }));
    // The authored cue tracks and each ridden animal's own gait track reach the performance as one set of tracks.
    const cues: NonNullable<IAutoMovieMotionPerformance["cues"]> =
      Object.fromEntries(
        Object.entries({ ...composition.cues, ...gaits }).map(
          ([id, track]) => [
            id,
            "type" in track
              ? track
              : track.map(({ name, seconds }) => ({ name, time: seconds })),
          ],
        ),
      );
    const source: IAutoMovieMotionPerformance = {
      type: "performance", id: "gallery", location: playMovement.location,
      performers: [...performers, ...staged.value.moving], cues, props, forces: composition.forces,
    };
    const textiles = props.filter((prop) => prop.soft !== undefined);
    const warnings = [...(staged.warnings ?? []), ...(worn.warnings ?? []), ...(node.warnings ?? [])];
    const errors = [
      ...(staged.success ? [] : staged.errors),
      ...(worn.success ? [] : worn.errors),
      ...(node.success ? [] : node.errors),
    ];
    const roots = compiler.replace([...models.values()].map((model) => model.declaration));
    warnings.push(...(roots.warnings ?? []));
    if (!roots.success) errors.push(...roots.errors);
    const people = figures.map(({ subject }) => subject);
    const result = compiler.motion.author.prepare(source, {
      ...(demand ?? {}),
      keypoints: demand?.keypoints ?? (hold ? [] : people),
      polygon: demand?.polygon ?? (polygon ? people : []),
    });
    warnings.push(...(result.warnings ?? []));
    if (!result.success) errors.push(...result.errors);
    if (result.value === null) return { success: false, value: null, errors, warnings };
    if (polygon) {
      const fitted = new Set((composition.objects ?? []).flatMap((object) =>
        object.worn && !("bone" in object.worn) ? [object.worn.subject] : []));
      for (const figure of figures) {
        const human = PlaygroundBodies.source(figure.body, figure.subject);
        const bind = compiler.model.product(human, { type: "polygonBind" });
        const rig = compiler.model.product(human, { type: "humanoid" });
        warnings.push(...(bind.warnings ?? []), ...(rig.warnings ?? []));
        if (!bind.success) errors.push(...bind.errors);
        if (!rig.success) errors.push(...rig.errors);
        if (bind.success && rig.success) figure.bones = playgroundFigureBones(bind.value, rig.value);
        if (fitted.has(figure.subject)) {
          const measure = compiler.model.product(human, { type: "measure" });
          warnings.push(...(measure.warnings ?? []));
          if (!measure.success) errors.push(...measure.errors);
          else figure.measure = measure.value;
        }
      }
    }
    const value: IBuilt = {
      source, performance: result.value, figures, models, trajectories: staged.value.trajectories,
      ...(textiles.length ? { textiles } : {}),
    };
    return errors.length ? { success: false, value, errors, warnings } : { success: true, value, warnings };
  }

  /** Cut and fit each garment on the performer who wears it. */
  function garments(
    composition: IPlaygroundComposition,
    compiler: AutoMovieCompiler,
  ): IAutoMovieResult<IAutoMovieMotionPerformance.IProp[], IAutoMovieError> {
    const value: IAutoMovieMotionPerformance.IProp[] = [];
    const errors: IAutoMovieError[] = [];
    const warnings: IAutoMovieError[] = [];
    for (const garment of composition.garments ?? []) {
      const { subject, wearer } = garment;
      const performer = composition.performers.find((one) => one.subject === wearer);
      if (performer === undefined) {
        errors.push(PlaygroundConstraintRefusal.finding(
          subject, "garments.wearer", wearer,
          `No performer is named ${wearer}.`,
          "Name a performer of the composition as the wearer.",
        ));
        continue;
      }
      const made = PlaygroundConstraintRefusal.located(playgroundTrousers(garment, performer, compiler), subject);
      warnings.push(...(made.warnings ?? []));
      if (made.success) value.push(made.value);
      else errors.push(...made.errors);
    }
    return errors.length === 0
      ? { success: true, value, warnings }
      : { success: false, value, errors, warnings };
  }
}
