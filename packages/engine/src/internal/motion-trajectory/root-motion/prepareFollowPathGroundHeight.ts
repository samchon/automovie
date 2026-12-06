import type { AutoMoviePathGround } from "@automovie/interface";

/**
 * A reader of the ground height at a plan point: scalar plane, callback, or
 * flat 0.
 */
export function prepareFollowPathGroundHeight(
  ground: AutoMoviePathGround | undefined,
): (x: number, z: number) => number {
  if (ground === undefined) return (): number => 0;
  if (typeof ground === "number") return (): number => ground;
  return ground;
}
