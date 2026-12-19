import { classifyGarmentPair } from "./classifyGarmentPair";
import { garmentEdgeEdgeTime, garmentPointTriangleTime } from "./garmentPairCcd";
import { measureGarmentPair } from "./measureGarmentPair";
import { readGarmentPair } from "./readGarmentPair";

/** Part of the current separation kept at the end of a step. */
const REMAINDER: number = 0.1;
/** Time below which the source retries with the plain offset and rescales. */
const SMALL_TIME: number = 1e-6;

const pose: Float64Array = new Float64Array(9);
const start: Float64Array = new Float64Array(12);
const end: Float64Array = new Float64Array(12);

/**
 * Shorten a step so that one pair stays outside its offset.
 *
 * Codim-IPC 9c6cbe3a (Apache-2.0), `Math/Distance/CCD_OIPC.h`,
 * `Point_Triangle_CCD` and `Edge_Edge_CCD`: find the time at which the pair
 * reaches the offset plus a tenth of its current separation with
 * `CTCD::vertexFaceCTCD` or `CTCD::edgeEdgeCTCD`. A hit below one
 * microsecond retries against the offset itself and takes nine tenths of
 * that time. Return the given step when the pair stays clear over all of it.
 */
export function advanceGarmentPair(
  edges: boolean,
  vertices: readonly number[],
  positions: ArrayLike<number>,
  steps: ArrayLike<number>,
  offset: number,
  limit: number,
): number {
  const bound: number = boundMotion(edges, vertices, steps);
  if (bound === 0) return limit;
  readGarmentPair(edges, vertices, positions, pose);
  let square: number = separate(edges);
  if (edges && square <= offset * offset) square = endpoints();
  const distance: number = Math.sqrt(square);
  const free: number = (square - offset * offset) / (distance + offset);
  // A pair that does not start outside its offset admits no motion.
  if (!(free > 0)) return 0;
  // The distance cannot fall faster than the relative motion bound.
  if ((1 - REMAINDER) * free > bound * limit) return limit;
  for (let k: number = 0; k < 4; ++k)
    for (let axis: number = 0; axis < 3; ++axis) {
      const slot: number = 3 * vertices[k]! + axis;
      start[3 * k + axis] = positions[slot]!;
      end[3 * k + axis] = positions[slot]! + steps[slot]!;
    }
  const target: number = offset + REMAINDER * free;
  const earliest: number | null = timeOfImpact(edges, target);
  if (earliest === null) return limit;
  let time: number = earliest;
  if (time < SMALL_TIME) {
    const raw: number | null = timeOfImpact(edges, offset);
    if (raw === null) return limit;
    time = (1 - REMAINDER) * raw;
  }
  return Math.min(limit, time);
}

function timeOfImpact(edges: boolean, distance: number): number | null {
  return edges
    ? garmentEdgeEdgeTime(start, end, distance)
    : garmentPointTriangleTime(start, end, distance);
}

function separate(edges: boolean): number {
  return measureGarmentPair(edges, classifyGarmentPair(edges, pose), pose);
}

/**
 * Far, nearly parallel edges can round to an admitted distance, as the
 * source observes. It then takes the closest end points instead.
 */
function endpoints(): number {
  let square: number = Infinity;
  for (const type of [0, 1, 3, 4])
    square = Math.min(square, measureGarmentPair(true, type, pose));
  return square;
}

/** Largest relative travel of the two features about their mean motion. */
function boundMotion(
  edges: boolean,
  vertices: readonly number[],
  steps: ArrayLike<number>,
): number {
  let x: number = 0;
  let y: number = 0;
  let z: number = 0;
  for (const i of vertices) {
    x += steps[3 * i]! / 4;
    y += steps[3 * i + 1]! / 4;
    z += steps[3 * i + 2]! / 4;
  }
  let first: number = 0;
  let second: number = 0;
  for (let k: number = 0; k < 4; ++k) {
    const i: number = 3 * vertices[k]!;
    const square: number = (steps[i]! - x) ** 2 + (steps[i + 1]! - y) ** 2 +
      (steps[i + 2]! - z) ** 2;
    if (k < (edges ? 2 : 1)) first = Math.max(first, square);
    else second = Math.max(second, square);
  }
  return Math.sqrt(first) + Math.sqrt(second);
}
