import { AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_HAIR_SOURCE_HEIGHT } from "./HUMAN_HAIR_SOURCE_HEIGHT";

/** Prepare the local lower contour of one cut, in source-head metres. */
export function prepareHumanHairHem(
  places: readonly AutoMovieVector3Tuple[],
): (vertex: number, tip: number, reach: number) => number {
  const grid: Map<number, number[]> = indexHem(places);
  return (vertex, tip, reach): number => hem(places, grid, vertex, tip, reach);
}

/** Bin every corner into horizontal 55 mm cells keyed by packed integers so `hem` scans only its 3x3 neighbourhood. */
function indexHem(
  places: readonly AutoMovieVector3Tuple[],
): Map<number, number[]> {
  const grid: Map<number, number[]> = new Map();
  for (let i: number = 0; i < places.length; ++i) {
    const [x, , z]: AutoMovieVector3Tuple = places[i]!;
    const key: number = packHemCell(Math.floor(x / HEM_SPAN), Math.floor(z / HEM_SPAN));
    let bucket: number[] | undefined = grid.get(key);
    if (bucket === undefined) {
      bucket = [];
      grid.set(key, bucket);
    }
    bucket.push(i);
  }
  for (const bucket of grid.values())
    bucket.sort((a: number, b: number): number => places[a]![1] - places[b]![1]);
  return grid;
}

function packHemCell(cx: number, cz: number): number {
  return (cx + HEM_CELL_BIAS) * HEM_CELL_STRIDE + (cz + HEM_CELL_BIAS);
}

const HEM_CELL_BIAS: number = 16384;
const HEM_CELL_STRIDE: number = 32768;

/**
 * How much of the core shows at a corner, less toward the hem. One shorter lock near it
 * leaves no hole, for the hem is the lowest within 55 millimetres.
 *
 * The source shows all that lies above the ears, for none of its cuts ends there. Here only a
 * corner whose hairs end near it belongs to a hem, and the forehead under long hair does not.
 * A shorter cut thins out over a shorter way.
 *
 * @param tip Mean way from here to the tips of the hairs that make the core, metres.
 * @param reach Mean length of those hairs, metres.
 */
function hem(
  places: readonly AutoMovieVector3Tuple[],
  grid: ReadonlyMap<number, readonly number[]>,
  i: number,
  tip: number,
  reach: number,
): number {
  const [x, y, z]: AutoMovieVector3Tuple = places[i]!;
  const length: number = Math.min(1, reach / LONG);
  let level: number = y;
  const cx: number = Math.floor(x / HEM_SPAN);
  const cz: number = Math.floor(z / HEM_SPAN);
  const spanSq: number = HEM_SPAN * HEM_SPAN;
  for (let dz: number = -1; dz <= 1; ++dz)
    for (let dx: number = -1; dx <= 1; ++dx) {
      const bucket: readonly number[] | undefined = grid.get(
        packHemCell(cx + dx, cz + dz),
      );
      if (bucket === undefined) continue;
      for (let b: number = 0; b < bucket.length; ++b) {
        const [ox, oy, oz]: AutoMovieVector3Tuple = places[bucket[b]!]!;
        if (oy >= level) break;
        const dxGap: number = ox - x;
        const dzGap: number = oz - z;
        const gap: number = dxGap * dxGap + dzGap * dzGap;
        if (gap < spanSq) level = Math.min(level, oy + 0.4 * Math.sqrt(gap));
      }
    }
  const back: number = 1 - AutoMovieGeometryUnitStepOperations.smoothstepBetween(-0.07, 0, x);
  const fade: number = length * (0.14 - 0.035 * back);
  // Short cuts rest on the upper crown rather than hanging as a free curtain hem.
  const crownHold: number = AutoMovieGeometryUnitStepOperations.smoothstepBetween(0.08, 0.34, y / HUMAN_HAIR_SOURCE_HEIGHT) *
    (1 -
    AutoMovieGeometryUnitStepOperations.smoothstepBetween(0.5, 0.85, reach / HUMAN_HAIR_SOURCE_HEIGHT));
  return 1 -
    (1 -
    crownHold) * (0.98 -
    0.02 * back) * (1 -
    AutoMovieGeometryUnitStepOperations.smoothstepBetween(fade, 2 * fade, tip)) * (1 -
    AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, fade, y - level));
}

/** Horizontal search radius for the local hem level, metres. */
const HEM_SPAN: number = 0.055;

/** Derived: length of the source's long hair, over which the width of its hem stands, metres. */
const LONG: number = 0.3;
