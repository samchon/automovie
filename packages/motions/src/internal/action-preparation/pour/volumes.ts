import type { IAutoMovieMotionHumanPour } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/**
 * Admit the volumes before any arithmetic.
 */
export function volumes(p: IAutoMovieMotionHumanPour.IParams): void {
  if (
    p.transferMl <= 0 ||
    p.transferMl > p.sourceMl ||
    p.targetMl < 0 ||
    p.capacityMl <= 0 ||
    p.targetMl > p.capacityMl
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "transferMl",
      value: p.transferMl,
      reason:
        "the pour needs volumes, enough liquid in the source and a recipient filled no higher than its capacity",
      fix: "supply the initial fills and capacity in millilitres and discharge at most the available source volume",
    });
}
