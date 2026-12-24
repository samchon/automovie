import type {
  IAutoMovieAffordanceJoint,
  IAutoMovieAffordanceTravelRange,
} from "@automovie/interface";

import type { IJointTraits } from "./IJointTraits";
import { JOINT_TRAITS } from "./JOINT_TRAITS";

/**
 * The travel range of an articulation affordance: degrees for one that turns, metres for
 * one that slides.
 *
 * It runs from minus its `reverse` to its `travel`, as `IAutoMovieAffordanceJoint.travel` and
 * `reverse` state. What it does when it states one of them alone, or none, is a trait of
 * its kind: a `crank` without `travel` has no limit, a `wheel` without `reverse` turns as
 * far to either side, and any other joint stands where nothing is stated.
 *
 * @param affordance The articulation.
 * @returns The least and greatest travel; null for an end without a limit.
 */
export function affordanceTravelRange(
  { kind, travel, reverse }: Pick<IAutoMovieAffordanceJoint, "kind" | "travel" | "reverse">,
): IAutoMovieAffordanceTravelRange.IResult {
  const traits: IJointTraits = JOINT_TRAITS[kind];
  if (traits.endless && travel === undefined)
    return { minimum: null, maximum: null };
  const most: number = travel ?? 0;
  return { minimum: 0 - (reverse ?? (traits.alike ? most : 0)), maximum: most };
}
