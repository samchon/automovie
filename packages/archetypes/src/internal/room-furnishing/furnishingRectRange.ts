import type { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";

/**
 * The inclusive metre range from `minimum` to `maximum`, for a refusal's
 * `feasible` field.
 *
 * @param minimum The range's low end, metres.
 * @param maximum The range's high end, metres.
 * @returns The range record.
 */
export function furnishingRectRange(minimum: number, maximum: number): AutoMovieArchetypeRefusal.IRange {
  return { kind: "range", minimum, maximum, unit: "m" };
}
