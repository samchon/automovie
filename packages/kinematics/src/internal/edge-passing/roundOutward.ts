import { AutoMovieGeometryMath } from "@automovie/geometry";

/** The next number beside a rounded result, which bounds the exact one. An open bound stays open. */
export function roundOutward(value: number, upper: boolean): number {
  if (Math.abs(value) === Infinity) return value;
  if (Math.abs(value) === Number.MAX_VALUE && value > 0 === upper) return upper ? Infinity : -Infinity;
  return AutoMovieGeometryMath.adjacentFloat64(value, upper);
}
