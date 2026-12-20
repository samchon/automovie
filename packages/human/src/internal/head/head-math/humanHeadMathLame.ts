import { AutoMovieGeometryMath } from "@automovie/geometry";
/** Lame field of a unit super-ellipse. */
export function humanHeadMathLame(a: number, b: number, n: number): number {
  return AutoMovieGeometryMath.pow(
    AutoMovieGeometryMath.pow(Math.abs(a), n) + AutoMovieGeometryMath.pow(Math.abs(b), n),
    1 / n,
  );
}
