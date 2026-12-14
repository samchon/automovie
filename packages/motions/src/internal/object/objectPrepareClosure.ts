import { AutoMovieCoreRigidTransform } from "@automovie/core";
import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** Bind the displayed grip at closure to measure a prop's fixed hand-local offset. */
export function objectPrepareClosure(
  hand: IAutoMovieRigidTransform,
): (prop: IAutoMovieRigidTransform) => IAutoMovieRigidTransform {
  return AutoMovieCoreRigidTransform.prepareRelative(hand);
}
