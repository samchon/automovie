import { AutoMovieCoreMath } from "@automovie/core";

/** Choose the equivalent heading that makes the shortest turn from near. */
export function jumpPathUnwrap(angle: number, near: number): number {
  return near + AutoMovieCoreMath.wrapDegrees(angle - near);
}
