import type { IAutoMovieViewAxis } from "@automovie/interface";

/**
 * A skin-owned attachment's entire path follows its resolved skin datum.
 *
 * @evidence contracts/development/implementation.md#principled-implementation Mammary/nasal source paths have no independent distal bone support; borrowing the whole skin-defined axis carries their tip and complete plane2 with that root.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure The same explicit source policy is consumed by the real field law and its translated-root/free-path scenario.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts No hidden bone handoff pins a free mound tip or compensates its source later.
 * @evidence contracts/development/common.md#meaningful-documentation Distinguishes a skin-owned path from the independent bony limb handoff.
 * @evidence contracts/development/implementation.md#efficient-algorithms Constant work with no allocation.
 * @evidence contracts/development/implementation.md#reuse-equivalent-work Borrows the exact resolved skin path and its actual derivatives.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources The caller owns the borrowed path lifetime; no extra state is retained.
 */
export function humanNativeControlLawSkinPath(
  skin: IAutoMovieViewAxis.IAxis,
): IAutoMovieViewAxis.IAxis {
  return skin;
}
