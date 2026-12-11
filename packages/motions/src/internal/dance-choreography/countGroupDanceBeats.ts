import type { IAutoMovieMotionHumanGroupDance } from "@automovie/interface";

import type { IGroupDanceCount } from "./IGroupDanceCount";
import { HumanMotionBound } from "../human-refusal-diagnostics/HumanMotionBound";

/**
 * Count a group dance.
 *
 * @param p The kind, the repeats and the variation.
 * @returns The count.
 * @throws {Error} When the repeats are no whole number or the
 * variation is negative.
 */
export function countGroupDanceBeats(
  p: Pick<
    IAutoMovieMotionHumanGroupDance.IParams,
    "kind" | "repeats" | "vary"
  >,
): IGroupDanceCount {
  const repeats: number = HumanMotionBound.whole(
    "repeats",
    p.repeats ?? 1,
  );
  const vary: number = p.vary ?? 0.02;
  HumanMotionBound.least("vary", vary, 0, "s");
  return { repeats, vary, counts: (p.kind === "conga" ? 4 : 8) * repeats };
}
