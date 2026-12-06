import {
  AutoMovieMotionHumanRefusal,
} from "../../../law/AutoMovieMotionHumanRefusal";

/**
 * The solver's refusals on the props' axes: its `carry` (no grip of the key in
 * reach) is the key's holds, its `mass` (a negative or unbalanceable load) the
 * extra load.
 */
export function solved<T>(solve: () => T): T {
  try {
    return solve();
  } catch (error) {
    if (
      !(error instanceof AutoMovieMotionHumanRefusal) ||
      (error.axis !== "carry" && error.axis !== "mass")
    )
      throw error;
    throw new AutoMovieMotionHumanRefusal({
      kind: error.kind,
      axis: error.axis === "carry" ? "key.holds" : "extra",
      value: error.value,
      feasible: error.feasible ?? null,
      reason: error.reason,
      fix: error.fix,
    });
  }
}
