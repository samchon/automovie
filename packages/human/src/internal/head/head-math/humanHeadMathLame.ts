import { AutoMovieEngineMath } from "@automovie/engine";

/** Lame field of a unit super-ellipse. */
export function humanHeadMathLame(a: number, b: number, n: number): number {
  return AutoMovieEngineMath.pow(AutoMovieEngineMath.pow(Math.abs(a), n) + AutoMovieEngineMath.pow(Math.abs(b), n), 1 / n);
}
