import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_HAIR_BRIGHTEST } from "../hair-material/HUMAN_HAIR_BRIGHTEST";
import type { IHumanHairStrands } from "./IHumanHairStrands";

/**
 * Mean shade of the hair that shows from outside, over the colour of the cut.
 *
 * A swatch is the colour of a whole bundle, read from outside, so the bundle's
 * own shadows are in it already. The outer hair must therefore have the
 * swatch as its mean. What shows is the farthest hair in every direction from the
 * middle of the head, one point for each square of the grid that shades it.
 *
 * @param strands Hair of the cut.
 * @param colours Factors of `colourHumanHair` for hair of a single colour.
 * @param centre Middle of the head, figure metres.
 */
export function measureHumanHairOutside(
  { count, points, positions }: Pick<IHumanHairStrands, "count" | "points" | "positions">,
  colours: Float32Array,
  centre: AutoMovieVector3Tuple,
): number {
  const outer: Map<number, number> = new Map();
  const reach: Float32Array = new Float32Array(count * points);
  for (let point: number = 0; point < reach.length; ++point) {
    if (point % points === 0) continue;
    const x: number = positions[3 * point]! - centre[0];
    const y: number = positions[3 * point + 1]! - centre[1];
    const z: number = positions[3 * point + 2]! - centre[2];
    const far: number = Math.hypot(x, y, z);
    if (far === 0) continue;
    reach[point] = far;
    const [a, b, c]: number[] = [x, y, z].map(
      (value: number): number => Math.round(value / far / CELL) + SIDE / 2,
    );
    const cell: number = a! + SIDE * (b! + SIDE * c!);
    const held: number | undefined = outer.get(cell);
    if (held === undefined || reach[held]! < far) outer.set(cell, point);
  }
  let sum: number = 0;
  for (const point of outer.values()) sum += colours[3 * point]!;
  return HUMAN_HAIR_BRIGHTEST * sum / outer.size;
}

/** Edge of a square of directions, 5 mm at a tenth of a metre. */
const CELL: number = 0.05;

/** Squares along each axis of a grid that holds every direction. */
const SIDE: number = 64;
