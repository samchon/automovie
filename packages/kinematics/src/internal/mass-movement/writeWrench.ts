import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

/** Write a force and a moment as six numbers in the order of a wrench cone. */
export function writeWrench(force: Vector, moment: Vector): readonly number[] {
  return [force.x, force.y, force.z, moment.x, moment.z, moment.y];
}
