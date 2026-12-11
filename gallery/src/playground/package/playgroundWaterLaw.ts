import { AutoMovieEngineFluid, AutoMovieEngineGravity } from "@automovie/engine";
import type {
  IAutoMovieFluidDomain,
  IAutoMovieFluidState,
  IAutoMovieFluidSurface,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionSail, AutoMovieMotionWave } from "@automovie/motions";

import { SceneArchetype } from "../../scenes/package/SceneArchetype";
import type { ITake } from "../../takes/structures/ITake";
import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";
import type { IPlaygroundOcean, IPlaygroundWaterLaw } from "../structures/IPlaygroundWaterLaw";
import { PlaygroundConstraintRefusal } from "./PlaygroundConstraintRefusal";

/** Prepare a fixed footprint once, then read the law's visible surface by time. */
export function playgroundWaterLaw(
  law: IPlaygroundWaterLaw,
  object: IPlaygroundComposition.IObject,
  end: number,
  hull?: { length: number; heading: number },
  preparedOcean?: playgroundWaterLaw.IOcean,
): (seconds: readonly number[], roots?: readonly IAutoMovieVector3[]) => ITake.IWater {
  if (object.producer !== "createPoolWater" || object.yaw !== 0 || object.rotation !== undefined)
    throw new Error(`${law.name} needs a level stock pool aligned to the world axes`);
  const { width, length } = SceneArchetype.model(object).dimensions;
  if (width === undefined || length === undefined)
    throw new Error("The water archetype did not declare its footprint");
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
      fixedStepDuration: dt, gravity: AutoMovieEngineGravity.STANDARD, drag: 0, dryDepth: 0,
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
  const validation = AutoMovieEngineFluid.validateFluidDomain({ domain });
  if (!validation.success)
    throw PlaygroundConstraintRefusal.failure(object.subject, validation.errors);
  const initial: IAutoMovieFluidState = AutoMovieEngineFluid.simulateFluidDomain(domain, 0);

  if (law.name === "AutoMovieMotionWave.spray") {
    // Flat, sealed water at rest is a fixed point. The spray clock advances
    // without replaying the unchanged solver arrays or recreating its mesh.
    const states: IAutoMovieFluidState[] = Array.from(
      { length: domain.solver.maxSteps + 1 },
      (_, step) => ({ ...initial, step, time: step * dt }),
    );
    const prepared: AutoMovieMotionWave.IPreparedSpray = PlaygroundConstraintRefusal.read(
      AutoMovieMotionWave.spray({ domain, states, start: 0 }),
      object.subject,
    );
    const surface: IAutoMovieFluidSurface | null = prepared.surface(0);
    if (surface === null) throw new Error("The stock spray has no water surface at its cue");
    const { mesh, ...shape } = surface;
    const { indices, uvs, positions } = mesh;
    const normals: number[] | null = mesh.normals?.map(jsonZero) ?? null;
    return (seconds: readonly number[]): ITake.IWater => ({
      subject: object.subject,
      topology: { indices, uvs },
      surfaces: [{ ...shape, mesh: { positions, normals } }],
      spray: seconds.map((time) => prepared.at(time)),
    });
  }

  const readSurface: (state: IAutoMovieFluidState) => IAutoMovieFluidSurface =
    AutoMovieEngineFluid.prepareFluidSurfaceGeometry(domain);
  const rest: IAutoMovieFluidSurface = readSurface(initial);
  if (law.name === "AutoMovieMotionSail.prepareWake") {
    if (hull === undefined) throw new Error("A wake needs the stock hull it follows");
    const { speed, height } = law.params;
    const stamp = AutoMovieMotionSail.prepareWake({ length: hull.length, speed, height });
    const heading: number = hull.heading * Math.PI / 180;
    const sin: number = Math.sin(heading);
    const cos: number = Math.cos(heading);
    const { indices, uvs, positions } = rest.mesh;
    return (seconds, roots): ITake.IWater => ({
      subject: object.subject,
      topology: { indices, uvs },
      surfaces: seconds.map((time, step) => {
        const root: IAutoMovieVector3 = roots![step]!;
        const depths: number[] = initial.depth.map((base, index): number => {
          const x: number = positions[3 * index]! - root.x;
          const z: number = positions[3 * index + 2]! - root.z;
          const waterDepth: number = base + stamp({ x: x * cos - z * sin, y: 0, z: x * sin + z * cos });
          if (!(waterDepth > 0 && Number.isFinite(waterDepth)))
            throw new Error("The wake must leave the entire stock surface wet");
          return waterDepth;
        });
        const { mesh, ...surface } = readSurface({ ...initial, step, time, depth: depths });
        return { ...surface, mesh: { positions: mesh.positions, normals: mesh.normals?.map(jsonZero) ?? null } };
      }),
    });
  }
  const water: playgroundWaterLaw.IOcean = preparedOcean ?? ocean(law, object);
  const bounds = rest.bounds!;
  const minimum: IAutoMovieVector3 = { ...bounds.min, y: level + law.params.level - water.crest };
  const maximum: IAutoMovieVector3 = { ...bounds.max, y: level + law.params.level + water.crest };
  return (seconds: readonly number[]): ITake.IWater => ({
    subject: object.subject,
    topology: { indices: rest.mesh.indices, uvs: rest.mesh.uvs },
    surfaces: seconds.map((time, step): ITake.IWater["surfaces"][number] => {
      const positions: number[] = rest.mesh.positions.slice();
      const normals: number[] = [];
      const flow: number[] = [];
      for (let i: number = 0; i < positions.length; i += 3) {
        const sample = water.at(positions[i]!, positions[i + 2]!, time);
        positions[i + 1] = sample.height;
        normals.push(jsonZero(sample.normal.x), jsonZero(sample.normal.y), jsonZero(sample.normal.z));
        flow.push(jsonZero(sample.velocity.x), jsonZero(sample.velocity.z));
      }
      return {
        ...rest, step,
        bounds: { min: minimum, max: maximum },
        mesh: { positions, normals },
        flow,
      };
    }),
  });
}

export namespace playgroundWaterLaw {
  /** The numerical surface prepared by the ocean law. */
  export type IOcean = Extract<
    ReturnType<typeof AutoMovieMotionWave.ocean>,
    { success: true }
  >["value"];

  /** One authored field and the placed footprint it fills. */
  export interface IPlacedOcean {
    law: IPlaygroundOcean;
    object: IPlaygroundComposition.IObject;
    surface: IOcean;
  }

  /** Prepare each ocean once for both carrier placement and take sampling. */
  export function oceans(
    composition: IPlaygroundComposition,
  ): ReadonlyMap<string, IPlacedOcean> {
    const prepared: Map<string, IPlacedOcean> = new Map();
    for (const law of composition.water ?? []) {
      const object = composition.objects?.find(({ subject }) => subject === law.subject);
      if (object === undefined || object.producer !== "createPoolWater" ||
          object.yaw !== 0 || object.rotation !== undefined)
        throw new Error(`${law.subject} needs a level stock pool aligned to the world axes`);
      if (prepared.has(law.subject)) throw new Error(`${law.subject} has more than one ocean field`);
      prepared.set(law.subject, { law, object, surface: ocean(law, object) });
    }
    return prepared;
  }
}

/** Bind a declared ocean to its footprint's world waterline. */
function ocean(
  law: IPlaygroundOcean,
  object: IPlaygroundComposition.IObject,
): playgroundWaterLaw.IOcean {
  const result = AutoMovieMotionWave.ocean({
    ...law.params,
    level: (object.y ?? 0) + law.params.level,
  });
  return PlaygroundConstraintRefusal.read(result, object.subject);
}

/** Signed zero has one geometry value in the baked JSON header. */
function jsonZero(value: number): number {
  return value === 0 ? 0 : value;
}
