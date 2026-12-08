import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";

/** Refuse a descent whose feet do not share an actual branch of the named tree. */
export function enteredBranchRefusal(): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis: "route.to",
    value: "ground",
    reason: "the descent needs both entry feet on one branch of the tree",
    fix: "stage both feet on the same branch of the named tree before descending",
  });
}
