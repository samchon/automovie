import type { IAutoMovieHumanConicSection } from "@automovie/interface";

import type { AutoMovieHumanF1NativeSites } from "../../../generation/AutoMovieHumanF1NativeSites";
import "../../../generation/AutoMovieHumanF1Placing";
import { humanConicLoftReader } from "../../conic/conic-loft/humanConicLoftReader";
import { humanConicSectionResolve } from "../../conic/conic-section/humanConicSectionResolve";
import { humanF1NativeSitesRuns } from "./humanF1NativeSitesRuns";

/**
 * The half length of the blend window at every interior run end of a person's four paths, mm, for the smooth material map
 * (`AutoMovieHumanPathRuns.smooth`). A limb's are its turns' own half lengths: the stretch of path the joint already bends over.
 * The trunk's path has no turn, so each of its windows is the wall's mean guide reach at that run end (a change of length at a
 * segment origin spreads over about the wall's own radius there), held to half of each neighbouring run so no two windows overlap.
 *
 * @evidence contracts/development/implementation.md#principled-implementation A limb's window is its joint's turn; the trunk's is the section's own size at the segment origin, bounded by the runs it lies between.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure The limbs' halves are borrowed; the trunk takes one section read per origin.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts A run end outside the trunk's knots takes no window rather than an extrapolated section.
 * @evidence contracts/development/implementation.md#efficient-algorithms Three section reads.
 * @evidence contracts/development/implementation.md#reuse-equivalent-work Reads the runs once through `runs`.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources Returns four fresh arrays.
 */
export function humanF1NativeSitesWindows(input: AutoMovieHumanF1NativeSites.IInput): AutoMovieHumanF1NativeSites.ISites["runs"] {
  const { trunk, arm, hand, leg } = input.body;
  const ends: number[] = humanF1NativeSitesRuns(input).trunk;
  const read: (s: number) => number[] = humanConicLoftReader(trunk);
  function reach(s: number): number {
    if (s < trunk.knots[0]! || s > trunk.knots.at(-1)!) return 0;
    const chain: IAutoMovieHumanConicSection.IChain = humanConicSectionResolve(
      read(s),
      trunk.layout,
    );
    return chain.guides.reduce((sum: number, k: number): number => sum + Math.hypot(chain.input.points[k]![0], chain.input.points[k]![1]), 0) / chain.guides.length;
  }
  return {
    trunk: [1, 2, 3].map((k: number): number =>
      Math.min(
        reach(ends[k]!),
        (ends[k]! - ends[k - 1]!) / 2,
        (ends[k + 1]! - ends[k]!) / 2,
      ),
    ),
    arm: [...arm.halves],
    hand: [...hand.halves],
    leg: [...leg.halves],
  };
}
