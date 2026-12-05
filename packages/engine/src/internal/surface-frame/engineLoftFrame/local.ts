import type { IAutoMovieLoftSectionFrame } from "@automovie/interface";

/**
 * Project a world point to planar coordinates of a frame.
 *
 * A child chain uses it to phase vertices inherited from a parent ring near its
 * end plane.
 */
export function local(
  frame: IAutoMovieLoftSectionFrame,
  p: readonly [number, number, number],
): [number, number] {
  const d: [number, number, number] = [
    p[0] - frame.origin[0],
    p[1] - frame.origin[1],
    p[2] - frame.origin[2],
  ];
  return [dot(d, frame.u), dot(d, frame.v)];
}

/** Take the dot product. */
function dot(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
