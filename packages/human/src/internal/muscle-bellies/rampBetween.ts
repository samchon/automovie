import { AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";

/** A smooth step from 0 at `from` to 1 at `to`, which may lie below it. */
export function rampBetween(from: number, to: number, x: number): number {
  return AutoMovieGeometryUnitStepOperations.smoothstepBetween(from, to, x);
}
