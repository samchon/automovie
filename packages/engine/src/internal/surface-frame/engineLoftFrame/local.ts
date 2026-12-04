import type { IAutoMovieLoftSectionFrame } from "@automovie/interface";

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

/*
 * Dot product.
 */
function dot(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
