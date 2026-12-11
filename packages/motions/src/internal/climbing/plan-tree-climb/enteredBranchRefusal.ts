import { createHumanMotionAbort, type HumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";

/** Refuse a descent whose feet do not share an actual branch of the named tree. */
export function enteredBranchRefusal(): HumanMotionAbort {
  return createHumanMotionAbort({
    kind: "affordance",
    axis: "route.to",
    value: "ground",
    reason: "the descent needs both entry feet on one branch of the tree",
    fix: "stage both feet on the same branch of the named tree before descending",
  });
}
