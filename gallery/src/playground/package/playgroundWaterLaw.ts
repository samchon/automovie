import { AutoMoviePhysicsFluid } from "@automovie/physics";
import { AutoMovieGeometryGravity } from "@automovie/geometry";
import type {
  IAutoMovieConstraintError,
  IAutoMovieError,
  IAutoMovieFluidDomain,
  IAutoMovieResult,
  IAutoMovieFluidState,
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
): IAutoMovieResult<playgroundWaterLaw.Reader, IAutoMovieError, null> {
  if (object.yaw !== 0 || object.rotation !== undefined)
    return PlaygroundConstraintRefusal.unavailable(
      object.subject, "water.footprint", object.producer,
      `${law.name} needs a level stock pool aligned to the world axes.`,
      "Choose a stock pool at zero yaw without a rotation override.",
    );
  const model = preparedModel === undefined
    ? PlaygroundConstraintRefusal.located(SceneArchetype.prepare(object), object.subject)
    : { success: true as const, value: preparedModel, warnings: [] };
  if (!model.success) return model;
  const { width, length } = model.value.dimensions;
  if (width === undefined || length === undefined || !playgroundWaterLaw.hasSurface(model.value))
    return PlaygroundConstraintRefusal.unavailable(
      object.subject, "water.footprint", object.producer,
      "The model has no water surface with a measured footprint.",
      "Declare a water surface with width and length.",
    );
  const cellCount: number = law.name === "AutoMovieMotionSail.prepareWake" ? 41 : 17;
  // The wave mesh resolves at least four cells per shortest authored wave.
  const spacing: number | undefined =
    preparedOcean === undefined || law.name !== "AutoMovieMotionWave.ocean"
      ? undefined
      : (law.params.type === "sea"
          ? law.params.shortest
          : Math.min(...law.params.waves.map(({ length: wave }) => wave))) / 4;
  const columns: number =
    spacing === undefined ? cellCount : Math.max(cellCount, Math.ceil(width / spacing));
  const rows: number =
    spacing === undefined ? cellCount : Math.max(cellCount, Math.ceil(length / spacing));
  const depth: number = 0.2;
  const level: number = object.y ?? 0;
  const dt: number = 1 / 30;
  const domain: IAutoMovieFluidDomain = {
    id: object.subject,
    version: 1,
    units: "meter",
    grid: {
      columns, rows,
      cellX: width / columns, cellZ: length / rows,
      origin: { x: object.x - width / 2, y: level - depth, z: object.z - length / 2 },
    },
    solver: {
      fixedStepDuration: dt, gravity: AutoMovieGeometryGravity.STANDARD, drag: 0, dryDepth: 0,
      referenceDepth: depth, maxSteps: Math.ceil(end / dt),
    },
    boundaries: { xMin: "wall", xMax: "wall", zMin: "wall", zMax: "wall" },
    bed: new Array<number>(columns * rows).fill(0),
    depth: new Array<number>(columns * rows).fill(depth),
    solid: new Array<boolean>(columns * rows).fill(false),
    drains: [],
    sources: [],
    sprays: law.name === "AutoMovieMotionWave.spray" ? [{
      ...law.params, column: Math.floor(columns / 2), row: Math.floor(rows / 2),
    }] : [],
  };
  const validation = PlaygroundConstraintRefusal.located(
    AutoMoviePhysicsFluid.validate({ domain }),
    object.subject,
  );
  const warnings: IAutoMovieError[] = [...(model.warnings ?? []), ...(validation.warnings ?? [])];
  if (!validation.success) return { ...validation, warnings };
  const initial: IAutoMovieFluidState = AutoMoviePhysicsFluid.initial(domain);

  const readSurface: (state: IAutoMovieFluidState) => IAutoMovieFluidSurface =
    AutoMoviePhysicsFluid.prepareSurface(domain);
  const rest: IAutoMovieFluidSurface = readSurface(initial);
  if (law.name === "AutoMovieMotionWave.spray") {
    const setup = PlaygroundConstraintRefusal.located(
      playMovement(AutoMovieMotionWave.spray({ domain, start: 0 })),
      object.subject,
    );
    warnings.push(...(setup.warnings ?? []));
    if (!setup.success) return { ...setup, value: null, warnings };
    const spray = setup.value.spray!;
    const { indices, uvs } = rest.mesh;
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
      playMovement(AutoMovieMotionSail.prepareWake({ length: hull.length, speed, height })),
      object.subject,
    );
    warnings.push(...(wake.warnings ?? []));
    if (!wake.success) return { ...wake, value: null, warnings };
    const stamp = wake.value.surface!.at(0);
    const heading: number = hull.heading * Math.PI / 180;
    const sin: number = Math.sin(heading);
    const cos: number = Math.cos(heading);
    const { indices, uvs, positions } = rest.mesh;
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
        const depths: number[] = [];
        for (const [index, base] of initial.depth.entries()) {
          const x: number = positions[3 * index]! - root.x;
          const z: number = positions[3 * index + 2]! - root.z;
          const waterDepth: number = base + stamp(x * cos - z * sin, x * sin + z * cos).height;
          if (!(waterDepth > 0 && waterDepth < Infinity)) {
            const finding = PlaygroundConstraintRefusal.finding(
              object.subject, "water.height", height,
              "The wake leaves a dry or unrepresentable surface sample.",
              "Reduce the wake height to keep its entire footprint wet.",
              "range",
            );
            errors.push({ ...finding, location: {
              subject: object.subject,
              filmTime: time,
              point: { x: positions[3 * index]!, y: level, z: positions[3 * index + 2]! },
            } });
            return { ...previous, step };
          }
          depths.push(waterDepth);
        }
        previous = bakeSurface(readSurface({ ...initial, step, time, depth: depths }));
        return previous;
      });
      const value: ITake.IWater = { subject: object.subject, topology: { indices, uvs }, surfaces };
      return errors.length === 0 ? { success: true, value } : { success: false, value, errors };
    };
    return { success: true, value, warnings };
  }
  const prepared: IAutoMovieResult<IAutoMovieMotionMoved.ISurface, IAutoMovieError, null> =
    preparedOcean === undefined ? ocean(declareOcean(law, object), object.subject) : { success: true, value: preparedOcean };
  warnings.push(...(prepared.warnings ?? []));
  if (!prepared.success) return { ...prepared, warnings };
  const water = prepared.value;
  const bounds = rest.bounds!;
  const value: playgroundWaterLaw.Reader = (seconds) => ({ success: true, value: {
    subject: object.subject,
    topology: { indices: rest.mesh.indices, uvs: rest.mesh.uvs },
    surfaces: seconds.map((time, step): ITake.IWater["surfaces"][number] => {
      const positions: number[] = rest.mesh.positions.slice();
      const normals: number[] = [];
      const flow: number[] = [];
      const at = water.at(time);
      let lowest: number = Infinity;
      let highest: number = -Infinity;
      for (let i: number = 0; i < positions.length; i += 3) {
        const sample = at(positions[i]!, positions[i + 2]!);
        positions[i + 1] = sample.height;
        lowest = Math.min(lowest, sample.height);
        highest = Math.max(highest, sample.height);
        normals.push(jsonZero(sample.normal.x), jsonZero(sample.normal.y), jsonZero(sample.normal.z));
        flow.push(jsonZero(sample.velocity.x), jsonZero(sample.velocity.z));
      }
      return {
        ...rest, step,
        bounds: { min: { ...bounds.min, y: lowest }, max: { ...bounds.max, y: highest } },
        mesh: { positions, normals },
        flow,
      };
    }),
  } });
  return { ...prepared, value, warnings };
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
  ): IAutoMovieResult<ReadonlyMap<string, IPlacedOcean>, IAutoMovieError> {
    const prepared: Map<string, IPlacedOcean> = new Map();
    const errors: IAutoMovieError[] = [];
    const warnings: IAutoMovieError[] = [];
    for (const law of composition.water ?? []) {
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
      const result = ocean(movement, object.subject);
      warnings.push(...(result.warnings ?? []));
      if (result.success) prepared.set(law.subject, { law, object, movement, surface: result.value });
      else errors.push(...result.errors);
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
): IAutoMovieResult<IAutoMovieMotionMoved.ISurface, IAutoMovieError, null> {
  const moved = PlaygroundConstraintRefusal.located(playMovement(movement), subject);
  return moved.success ? { ...moved, value: moved.value.surface! } : { ...moved, value: null };
}

/** Keep only geometry that varies between baked surface samples. */
function bakeSurface({ mesh, ...surface }: IAutoMovieFluidSurface): ITake.IWater["surfaces"][number] {
  return { ...surface, mesh: { positions: mesh.positions, normals: mesh.normals?.map(jsonZero) ?? null } };
}

/** Signed zero has one geometry value in the baked JSON header. */
function jsonZero(value: number): number {
  return value === 0 ? 0 : value;
}
