import type { AutoMovieArchetypeFriction } from "../../core/AutoMovieArchetypeFriction";

/** Returns a single coefficient or the arithmetic midpoint of its range. */
export function valueFrictionArchetype(
  value: number | AutoMovieArchetypeFriction.IRange,
): number {
  return typeof value === "number"
    ? value
    : (value.minimum + value.maximum) / 2;
}
