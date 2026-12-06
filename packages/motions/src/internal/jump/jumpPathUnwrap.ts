import { AutoMovieEngineMath } from "@automovie/engine";

/** Choose the equivalent heading that makes the shortest turn from near. */
export function jumpPathUnwrap(angle: number, near: number): number {
  return near + AutoMovieEngineMath.wrapDegrees(angle - near);
}
