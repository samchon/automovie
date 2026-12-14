import type { IDelaunayFace } from "./IDelaunayFace";

/**
 * One face by its three corners.
 * Parameter a: The first corner.
 * Parameter b: The second corner.
 * Parameter c: The third corner.
 * Returns: The face, its corners also sorted.
 */
export function delaunayFace(a: number, b: number, c: number): IDelaunayFace {
  const low: number = Math.min(a, b, c);
  const high: number = Math.max(a, b, c);
  return { corners: [a, b, c], low, middle: a + b + c - low - high, high };
}
