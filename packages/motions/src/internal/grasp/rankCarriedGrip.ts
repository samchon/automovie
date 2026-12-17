import type {
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanHand,
} from "@automovie/interface";

import { HUMAN_BEND_STRAIN_UNMADE } from "../bend-strain/HUMAN_BEND_STRAIN_UNMADE";
import type { IHumanGraspPlacement } from "./IHumanGraspPlacement";

/** Try the opposite end only when it can improve a strained carry. */
export function rankCarriedGrip<
  Reach extends Pick<IAutoMovieMotionHumanGrasp.IReach, "wrist" | "miss">,
>(
  first: Reach,
  tolerance: number,
  customCourse: boolean,
  closes: (wrist: IAutoMovieMotionHumanHand.IWrist) => boolean,
  prepareStrained: () => (reach: Reach) => number,
  opposite: () => readonly IHumanGraspPlacement[],
  reaches: (wrist: IAutoMovieMotionHumanHand.IWrist) => boolean,
  rank: (placements: readonly IHumanGraspPlacement[]) => Reach,
): Reach {
  // A first end that failed was kept only after the opposite nearest
  // pass found no closed grip holding every key of this rigid course.
  if (!customCourse && (first.miss > tolerance || !closes(first.wrist)))
    return first;
  const strained: (reach: Reach) => number = prepareStrained();
  const strain: number = strained(first);
  if (strain < HUMAN_BEND_STRAIN_UNMADE) return first;
  const all: readonly IHumanGraspPlacement[] = opposite();
  const reachable: readonly IHumanGraspPlacement[] = all.length <= 1
    ? all
    : all.filter((placement: IHumanGraspPlacement): boolean =>
        reaches(placement.wrist),
      );
  let far: Reach = rank(reachable.length === 0 ? all : reachable);
  if (
    reachable.length > 0 && reachable.length < all.length &&
    !(far.miss <= tolerance && closes(far.wrist))
  ) {
    // Keep the reachable winner in its original slot. Every other member
    // lost under the same stable cost order. If none closed, a newly
    // admitted wrist excludes that whole subset. A custom course can
    // change on each read and must see every candidate again.
    if (customCourse) far = rank(all);
    else {
      const tried: Set<IHumanGraspPlacement> = new Set(reachable);
      const winner: IAutoMovieMotionHumanHand.IWrist = far.wrist;
      far = rank(all.filter(
        (placement: IHumanGraspPlacement): boolean =>
          !tried.has(placement) || placement.wrist === winner,
      ));
    }
  }
  return far.miss <= tolerance && closes(far.wrist) && strained(far) < strain
    ? far
    : first;
}
