import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Assume the error of some stated numbers or vectors, from the greatest one of them.
 *
 * @param floor What is taken when all of them are 0.
 */
export function assumeError(stated: readonly unknown[], floor: number): number {
  const greatest: number = Math.max(0, ...stated.map(sizeOf));
  return greatest === 0 ? floor : PART * greatest;
}

/** The part of a stated value that is taken as its error when none is stated. An assumption, no measurement. */
const PART: number = 0.01;

function sizeOf(value: unknown): number {
  if (typeof value === "number") return Math.abs(value);
  return typeof value === "object" && value !== null
    ? Object.values(value).reduce(
        (sum: number, one: unknown): number => (typeof one === "number"
          ? AutoMovieGeometryMath.hypot(sum, one)
          : sum),
        0,
      )
    : 0;
}
