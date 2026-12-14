import { AutoMovieCoreMath } from "@automovie/core";

/** Lame field of a unit super-ellipse. */
export function humanHeadMathLame(a: number, b: number, n: number): number {
  return AutoMovieCoreMath.pow(
    AutoMovieCoreMath.pow(Math.abs(a), n) + AutoMovieCoreMath.pow(Math.abs(b), n),
    1 / n,
  );
}
