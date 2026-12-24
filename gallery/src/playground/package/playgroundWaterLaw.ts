import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieConstraintError,
  IAutoMovieError,
  IAutoMovieResult,
  IAutoMovieFluidSurface,
  IAutoMovieMotionMoved,
  IAutoMovieMotionMovementSurface,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionSail, AutoMovieMotionWave } from "@automovie/motions";

import { SceneArchetype } from "../../scenes/package/SceneArchetype";
import type { ITake } from "../../takes/structures/ITake";
import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";
import type { IPlaygroundOcean, IPlaygroundWaterLaw } from "../structures/IPlaygroundWaterLaw";
import { PlaygroundConstraintRefusal } from "./PlaygroundConstraintRefusal";
import { playMovement } from "./playMovement";

/** Prepare a fixed footprint once, then read the law's visible surface by time. */
export function playgroundWaterLaw(
  law: IPlaygroundWaterLaw,
  object: IPlaygroundComposition.IObject,
  end: number,
  hull?: playgroundWaterLaw.IHull,
  preparedOcean?: IAutoMovieMotionMoved.ISurface,
  preparedModel?: SceneArchetype.Model,
  compiler?: AutoMovieCompiler,
): IAutoMovieResult<playgroundWaterLaw.Reader, IAutoMovieError, playgroundWaterLaw.Reader | null> {
  if (object.yaw !== 0 || object.rotation !== undefined)
    return PlaygroundConstraintRefusal.unavailable(
      object.subject, "water.footprint", object.producer,
      `${law.name} needs a level stock pool aligned to the world axes.`,
      "Choose a stock pool at zero yaw without a rotation override.",
    );
  const owned = compiler === undefined;
  const session = compiler ?? new AutoMovieCompiler();
  try {
    if (preparedModel === undefined) {
      const built = PlaygroundConstraintRefusal.located(SceneArchetype.prepare(object, undefined, session), object.subject);
      const errors: IAutoMovieError[] = built.success ? [] : [...built.errors];
      const warnings: IAutoMovieError[] = [...(built.warnings ?? [])];
      if (built.value === null) return { success: false, value: null, errors, warnings };
      const water = playgroundWaterLaw(law, object, end, hull, preparedOcean, built.value, session);
      warnings.push(...(water.warnings ?? []));
      if (!water.success) errors.push(...water.errors);
      return water.success && errors.length === 0
        ? { ...water, warnings }
        : { success: false, value: water.value, errors, warnings };
    }
    const { width, length } = preparedModel.dimensions;
    if (width === undefined || length === undefined || !playgroundWaterLaw.hasSurface(preparedModel))
      return PlaygroundConstraintRefusal.unavailable(
        object.subject, "water.footprint", object.producer,
        "The model has no water surface with a measured footprint.",
        "Declare a water surface with width and length.",
      );
    const cellCount: number = law.name === "AutoMovieMotionSail.prepareWake" ? 41 : 17;
    const pool = PlaygroundConstraintRefusal.located(
      session.motion.physics.preparePool({
        id: object.subject,
        center: { x: object.x, y: object.y ?? 0, z: object.z },
        width,
        length,
        columns: cellCount,
        rows: cellCount,
        depth: 0.2,
        fixedStepDuration: 1 / 30,
        end,
        ...(law.name === "AutoMovieMotionWave.spray" ? { spray: law.params } : {}),
        ...(law.name === "AutoMovieMotionWave.ocean"
          ? { waves: { field: law.params, cellsPerWave: 4 } }
          : {}),
      }),
      object.subject,
    );
    const warnings: IAutoMovieError[] = [...(pool.warnings ?? [])];
    if (!pool.success) return { ...pool, warnings };
    const { domain, rest } = pool.value;
    const { indices, uvs } = rest.mesh;
    if (law.name === "AutoMovieMotionWave.spray") {
      const setup = PlaygroundConstraintRefusal.located(
        playMovement(AutoMovieMotionWave.spray({ domain, start: 0 }), { compiler: session }),
        object.subject,
      );
      warnings.push(...(setup.warnings ?? []));
      if (!setup.success) return { ...setup, value: null, warnings };
      const spray = setup.value.spray!;
      // The sealed water stays flat beneath its spray, so its mesh is drawn once.
      const value: playgroundWaterLaw.Reader = (seconds) => ({ success: true, value: {
        subject: object.subject,
        topology: { indices, uvs },
        surfaces: [bakeSurface(rest)],
        spray: seconds.map((time) => spray(time)),
      } });
      return { ...setup, value, warnings };
    }

    if (law.name === "AutoMovieMotionSail.prepareWake") {
      if (hull === undefined)
        return { ...PlaygroundConstraintRefusal.unavailable(
          object.subject, "water.hull", law.params.hull,
          "A wake needs the stock hull it follows.",
          "Choose a placed hull with admitted planing motion.",
        ), warnings };
      const { speed, height } = law.params;
      const wake = PlaygroundConstraintRefusal.located(
        playMovement(AutoMovieMotionSail.prepareWake({ length: hull.length, speed, height }), { compiler: session }),
        object.subject,
      );
      warnings.push(...(wake.warnings ?? []));
      if (!wake.success) return { ...wake, value: null, warnings };
      const sampleWake = pool.value.wake(wake.value.surface!, hull.heading);
      const value: playgroundWaterLaw.Reader = (seconds, roots) => {
        const errors: IAutoMovieConstraintError[] = [];
        let previous = bakeSurface(rest);
        const surfaces = seconds.map((time, step) => {
          if (errors.length > 0) return { ...previous, step };
          const root = roots?.[step];
          if (root === undefined) {
            errors.push(PlaygroundConstraintRefusal.finding(
              object.subject, "water.hull", law.params.hull,
              "The wake has no hull sample at this second.",
              "Keep the wake inside the placed hull's motion interval.",
              "temporal",
            ));
            return { ...previous, step };
          }
          const sampled = sampleWake(root, time, step);
          if (!sampled.success) {
            errors.push(...sampled.errors);
            return { ...previous, step };
          }
          previous = bakeSurface(sampled.value);
          return previous;
        });
        const value: ITake.IWater = { subject: object.subject, topology: { indices, uvs }, surfaces };
        return errors.length === 0 ? { success: true, value } : { success: false, value, errors };
      };
      return { success: true, value, warnings };
    }
    const prepared: IAutoMovieResult<IAutoMovieMotionMoved.ISurface, IAutoMovieError, null> =
      preparedOcean === undefined ? ocean(declareOcean(law, object), object.subject, session) : { success: true, value: preparedOcean };
    warnings.push(...(prepared.warnings ?? []));
    if (!prepared.success) return { ...prepared, warnings };
    const water = prepared.value;
    const value: playgroundWaterLaw.Reader = (seconds) => ({ success: true, value: {
      subject: object.subject,
      topology: { indices, uvs },
      surfaces: seconds.map((time, step): ITake.IWater["surfaces"][number] =>
        bakeSurface(pool.value.ocean(water, time, step)),
      ),
    } });
    return { ...prepared, value, warnings };
  } finally {
    if (owned) session.close();
  }
}

export namespace playgroundWaterLaw {
  /** Samples the displayed surface on the prepared film clock. */
  export type Reader = (
    seconds: readonly number[],
    roots?: readonly IAutoMovieVector3[],
  ) => IAutoMovieResult<ITake.IWater, IAutoMovieError>;

  /** A staged hull's size and world heading. */
  export interface IHull {
    length: number;
    heading: number;
  }
  /** One authored field and the placed footprint it fills. */
  export interface IPlacedOcean {
    law: IPlaygroundOcean;
    object: IPlaygroundComposition.IObject;
    movement: IAutoMovieMotionMovementSurface;
    surface: IAutoMovieMotionMoved.ISurface;
  }

  /** A water field must have a matching visible surface and footprint. */
  export function hasSurface(model: SceneArchetype.Model): boolean {
    return model.dimensions.width !== undefined && model.dimensions.length !== undefined &&
      model.affordances.some((site) => site.kind === "surface" && site.id === "water");
  }

  /** Prepare each ocean once for both carrier placement and take sampling. */
  export function oceans(
    composition: IPlaygroundComposition,
    compiler?: AutoMovieCompiler,
  ): IAutoMovieResult<ReadonlyMap<string, IPlacedOcean>, IAutoMovieError> {
    const prepared: Map<string, IPlacedOcean> = new Map();
    const errors: IAutoMovieError[] = [];
    const warnings: IAutoMovieError[] = [];
    const laws = composition.water ?? [];
    if (laws.length === 0) return { success: true, value: prepared, warnings };
    const owned = compiler === undefined;
    const session = compiler ?? new AutoMovieCompiler();
    try {
      for (const law of laws) {
        const object = composition.objects?.find(({ subject }) => subject === law.subject);
        if (object === undefined ||
            object.yaw !== 0 || object.rotation !== undefined) {
          errors.push(PlaygroundConstraintRefusal.finding(
            law.subject, "water.footprint", law.subject,
            `${law.subject} needs a level stock pool aligned to the world axes.`,
            "Choose a placed stock pool at zero yaw without a rotation override.",
          ));
          continue;
        }
        if (prepared.has(law.subject)) {
          errors.push(PlaygroundConstraintRefusal.finding(
            law.subject, "water.subject", law.subject,
            `${law.subject} has more than one ocean field.`,
            "Keep one ocean field per pool.",
          ));
          continue;
        }
        const movement: IAutoMovieMotionMovementSurface = declareOcean(law, object);
        const result = ocean(movement, object.subject, session);
        warnings.push(...(result.warnings ?? []));
        if (result.success) prepared.set(law.subject, { law, object, movement, surface: result.value });
        else errors.push(...result.errors);
      }
    } finally {
      if (owned) session.close();
    }
    return errors.length === 0
      ? { success: true, value: prepared, warnings }
      : { success: false, value: prepared, errors, warnings };
  }
}

/** Bind an authored ocean to its footprint's world waterline. */
function declareOcean(
  law: IPlaygroundOcean,
  object: IPlaygroundComposition.IObject,
): IAutoMovieMotionMovementSurface {
  return AutoMovieMotionWave.ocean({
    ...law.params,
    level: (object.y ?? 0) + law.params.level,
  });
}

/** Play a declared ocean's surface. */
function ocean(
  movement: IAutoMovieMotionMovementSurface,
  subject: string,
  compiler?: AutoMovieCompiler,
): IAutoMovieResult<IAutoMovieMotionMoved.ISurface, IAutoMovieError, null> {
  const moved = PlaygroundConstraintRefusal.located(playMovement(movement, { compiler }), subject);
  return moved.success ? { ...moved, value: moved.value.surface! } : { ...moved, value: null };
}

/** Keep only geometry that varies between baked surface samples. */
function bakeSurface({ mesh, flow, ...surface }: IAutoMovieFluidSurface): ITake.IWater["surfaces"][number] {
  return {
    ...surface,
    flow: flow.map(jsonZero),
    mesh: { positions: mesh.positions.map(jsonZero), normals: mesh.normals?.map(jsonZero) ?? null },
  };
}

/** Signed zero has one geometry value in the baked JSON header. */
function jsonZero(value: number): number {
  return value === 0 ? 0 : value;
}
