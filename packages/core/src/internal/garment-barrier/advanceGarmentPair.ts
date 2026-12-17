import { classifyGarmentPair } from "./classifyGarmentPair";
import { measureGarmentPair } from "./measureGarmentPair";
import { readGarmentPair } from "./readGarmentPair";

/** Part of the current separation kept at the end of a step. */
const REMAINDER: number = 0.1;

const pose: Float64Array = new Float64Array(9);
const motion: Float64Array = new Float64Array(9);

/**
 * Shorten a step so that one pair stays outside its offset.
 *
 * Additive continuous collision detection of Codim-IPC 9c6cbe3a
 * (Apache-2.0), `Math/Distance/CCD.h`, `Point_Triangle_CCD` and
 * `Edge_Edge_CCD`, with `eta` at 0.1. The relative coordinates remove the
 * mean motion from the distance, so it enters only the motion bound.
 * Return the given step when the pair stays clear over all of it.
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
  readGarmentPair(edges, vertices, steps, motion);
  let square: number = separate(edges);
  if (edges && square <= offset * offset) square = endpoints();
  let distance: number = Math.sqrt(square);
  let free: number = (square - offset * offset) / (distance + offset);
  const gap: number = REMAINDER * free;
  let time: number = 0;
  for (;;) {
    const advance: number = (1 - REMAINDER) * free / bound;
    for (let i: number = 0; i < 9; ++i) pose[i]! += advance * motion[i]!;
    square = separate(edges);
    if (edges && square <= offset * offset) square = endpoints();
    distance = Math.sqrt(square);
    free = (square - offset * offset) / (distance + offset);
    if (time && free < gap) return time;
    time += advance;
    if (time > limit) return limit;
    // A pair that does not start outside its offset admits no motion.
    if (!(advance > 0)) return 0;
  }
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
