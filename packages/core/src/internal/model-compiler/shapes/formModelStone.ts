import type {
  IAutoMovieModelShapeStone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { createFractalNoise3 } from "../../gradient-noise/createFractalNoise3";
import { GOLDEN_ANGLE } from "../GOLDEN_ANGLE";
import type { IModelSolid } from "../IModelSolid";
import { createModelCell } from "./createModelCell";

/**
 * An irregular stone as one convex cell on a flat base.
 *
 * Points spread over a sphere by the Fibonacci lattice (González 2010,
 * "Measurement of Areas on a Sphere Using Fibonacci and Latitude-Longitude
 * Lattices", Mathematical Geosciences 42) move out or in by fractal noise, and a
 * plane cuts the base. Those are the stages of Proc-Rock `29fb43a8e5`:
 * `DisplaceAlongNormalsModifier::modify` and `CutPlaneModifier::modify`
 * (`lib/src/mod`). The hull then turns until its longest level extent lies along
 * X and scales to the diameter.
 *
 * @throws {Error} If the diameter is not positive or the seed is no seed.
 */
export function formModelStone(shape: IAutoMovieModelShapeStone): IModelSolid {
  const { diameter } = shape;
  if (!(diameter > 0 && diameter < Infinity))
    throw new Error(`its diameter of ${diameter} is no positive length`);
  const points: IAutoMovieVector3[] = scatter(shape.seed);
  const [low, high]: [number, number] = extent(points, "y");
  const base: number = low + BASE_CUT * (high - low);
  const { x: dx, z: dz }: IAutoMovieVector3 = widest(points);
  const span: number = Math.hypot(dx, dz);
  const turned: IAutoMovieVector3[] = points.map(
    ({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 => ({
      x: (x * dx + z * dz) / span,
      y: Math.max(y, base) - base,
      z: (z * dx - x * dz) / span,
    }),
  );
  const [left, right]: [number, number] = extent(turned, "x");
  const [back, front]: [number, number] = extent(turned, "z");
  const scale: number = diameter / (right - left);
  const solid: IModelSolid = createModelCell(
    turned.map(
      ({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 => ({
        x: (x - (left + right) / 2) * scale,
        y: y * scale,
        z: (z - (back + front) / 2) * scale,
      }),
    ),
  );
  // Points the cut left inside the hull are no corners of the stone.
  return {
    ...solid,
    cell: { ...solid.cell!, points: solid.cell!.hull.vertices },
  };
}

/** Points near the unit sphere, each moved along its direction by noise. */
function scatter(seed: string): IAutoMovieVector3[] {
  const noise: (x: number, y: number, z: number) => number =
    createFractalNoise3(seed, OCTAVES, ROUGHNESS);
  return Array.from(
    { length: DIRECTIONS },
    (_: unknown, i: number): IAutoMovieVector3 => {
      const y: number = 1 - (2 * i + 1) / DIRECTIONS;
      const ring: number = Math.sqrt(1 - y * y);
      const x: number = ring * Math.cos(GOLDEN_ANGLE * i);
      const z: number = ring * Math.sin(GOLDEN_ANGLE * i);
      const reach: number = 1 + DISPLACEMENT * noise(x, y, z);
      return { x: x * reach, y: y * reach, z: z * reach };
    },
  );
}

/** From one to the other of the two points farthest apart in plan. */
function widest(points: readonly IAutoMovieVector3[]): IAutoMovieVector3 {
  let best: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  points.forEach((a: IAutoMovieVector3, i: number): void => {
    for (const b of points.slice(i + 1)) {
      const x: number = b.x - a.x;
      const z: number = b.z - a.z;
      if (Math.hypot(x, z) > Math.hypot(best.x, best.z)) best = { x, y: 0, z };
    }
  });
  return best;
}

function extent(
  points: readonly IAutoMovieVector3[],
  axis: "x" | "y" | "z",
): [number, number] {
  const values: number[] = points.map(
    (point: IAutoMovieVector3): number => point[axis],
  );
  return [Math.min(...values), Math.max(...values)];
}

/** Points cast over the sphere. */
const DIRECTIONS: number = 64;

/** Greatest share by which a point moves out or in. */
const DISPLACEMENT: number = 0.3;

/** Share of the height cut off as the base. */
const BASE_CUT: number = 0.2;

/** Layers of the noise, each at half the scale of the last. */
const OCTAVES: number = 3;

/** Amplitude of each layer as a share of the last. */
const ROUGHNESS: number = 0.5;
