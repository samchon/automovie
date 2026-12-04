import type { AutoMovieArchetypeFriction } from "../../../core/AutoMovieArchetypeFriction";

export function valueFrictionArchetype(value: number | AutoMovieArchetypeFriction.IRange): number {
  return typeof value === "number"
    ? value
    : (value.minimum + value.maximum) / 2;
}
