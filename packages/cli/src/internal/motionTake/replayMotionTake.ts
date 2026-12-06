import type {
  IAutoMovieComposition,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionTakeAnchor,
} from "@automovie/interface";

import type { AutoMovieCliMotionTake } from "../../motionTake/AutoMovieCliMotionTake";
import { loadProductionDependency } from "../production/imports/loadProductionDependency";
import type { IAutoMovieCliMotionTakeSource } from "../../motionTake/IAutoMovieCliMotionTakeSource";
import { assertMotionTakeDuration } from "./assertMotionTakeDuration";
import { readMotionTakeHumanInput } from "./readMotionTakeHumanInput";
import { selectMotionTakePerformance } from "./selectMotionTakePerformance";

/**
 * Prepare the Human owner once for reads on either side of an admitted anchor.
 * A branch retains its original runtime before the owner's continuation seam.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the admitted anchor and the transition between prepared Human runtimes.
 * @evidence contracts/development/implementation.md#principled-implementation Uses the same Human compiler for reopen and the owner's continuation gate for a changed suffix. Rejects inconsistent shot ownership or duration instead of adjusting either clock.
 * @evidence contracts/development/implementation.md#efficient-algorithms Selects the named owner input once and returns the compiled runtime along with its source-time selector. Only the selected shot is compiled; each later selector call tests one seam. All renderer or authoring reads share the prepared original and branch runtimes. The caller owns the returned Human performance and its preparation lifetime.
 */
export function replayMotionTake(
  root: string,
  source: IAutoMovieCliMotionTakeSource,
  anchor: IAutoMovieMotionTakeAnchor,
  parent?: IAutoMovieCliMotionTakeSource,
): AutoMovieCliMotionTake.IReplay {
  const motions: IMotionTakeRuntime = loadProductionDependency(
    root,
    "@automovie/motions",
  );
  const owner: IAutoMovieCliMotionTakeSource = parent ?? source;
  const input: IAutoMovieMotionHumanPerformance.IInput =
    readMotionTakeHumanInput(owner.human, anchor.shot);
  if (source.branch === undefined) {
    const performance: AutoMovieCliMotionTake.IPerformance =
      new motions.AutoMovieMotionHumanPerformance(input);
    assertMotionTakeDuration(anchor.shot, performance.end, owner.shots);
    return {
      source: performance,
      performanceAt: (): AutoMovieCliMotionTake.IPerformance => performance,
    };
  }
  if (!parent)
    throw new Error("take-provenance: branch requires its original source");

  const continuation: ReturnType<
    IMotionTakeRuntime["AutoMovieMotionHumanContinuation"]["compile"]
  > = motions.AutoMovieMotionHumanContinuation.compile(
    input,
    anchor.sourceSeconds,
    source.branch.retainedParts,
    source.branch.suffix,
  );
  assertMotionTakeDuration(anchor.shot, continuation.source.end, owner.shots);
  assertMotionTakeDuration(anchor.shot, continuation.branch.end, source.shots);
  return {
    ...continuation,
    performanceAt: selectMotionTakePerformance({
      entry: anchor.entry,
      ...continuation,
    }),
  };
}

/** Operations loaded from the installed Motions SDK beside the authoring. */
interface IMotionTakeRuntime {
  AutoMovieMotionHumanPerformance: new (
    input: IAutoMovieMotionHumanPerformance.IInput,
  ) => AutoMovieCliMotionTake.IPerformance;
  AutoMovieMotionHumanContinuation: {
    compile(
      input: IAutoMovieMotionHumanPerformance.IInput,
      sourceSeconds: number,
      retainedParts: number,
      suffix: IAutoMovieComposition,
    ): Required<
      Pick<AutoMovieCliMotionTake.IReplay, "source" | "branch" | "branchStart">
    >;
  };
}
