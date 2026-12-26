import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Way from a point inside to the corner between two sides, which lie so far off in one direction.
 *
 * Between two straight sides at a right angle the corner is that of a superellipse with this power: the quarter of an
 * ellipse at 2, and sharper the greater it is. No part of a side stays flat, as it does beside `roundHumanLess`.
 *
 * @param a Way to the one side. A direction that never meets it has `Infinity`.
 * @param b Way to the other one.
 */
export function roundHumanCorner(a: number, b: number, power: number): number {
  const near: number = Math.min(a, b);
  return near * AutoMovieGeometryMath.pow(1 + AutoMovieGeometryMath.pow(near / Math.max(a, b), power), -1 / power);
}
