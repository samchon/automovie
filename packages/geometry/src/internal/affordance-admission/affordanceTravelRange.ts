import type {
  IAutoMovieAffordanceJoint,
  IAutoMovieAffordanceTravelRange,
} from "@automovie/interface";

/**
 * The travel range of an articulation affordance: degrees for one that turns, metres for
 * one that slides.
 *
 * It runs from minus its `reverse` to its `travel`, and stands at 0 on a side that states
 * nothing. One that is `endless` and states no `travel` has no limit.
 *
 * @param affordance The articulation.
 * @returns The least and greatest travel; null for an end without a limit.
 */
export function affordanceTravelRange(
  { endless, travel, reverse }: Pick<IAutoMovieAffordanceJoint, "endless" | "travel" | "reverse">,
): IAutoMovieAffordanceTravelRange.IResult {
  return endless && travel === undefined
    ? { minimum: null, maximum: null }
    : { minimum: 0 - (reverse ?? 0), maximum: travel ?? 0 };
}
