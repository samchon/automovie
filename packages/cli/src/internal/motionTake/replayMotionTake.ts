import type {
  IAutoMovieComposition,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionTakeAnchor,
  IAutoMovieShot,
} from "@automovie/interface";

import { AutoMovieCliProduction } from "../../production/AutoMovieCliProduction";
import type { AutoMovieCliMotionTake } from "../../motionTake/AutoMovieCliMotionTake";
import type { IAutoMovieCliMotionTakeSource } from "../../motionTake/IAutoMovieCliMotionTakeSource";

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
  const motions: IMotionTakeRuntime = AutoMovieCliProduction.loadModule(
    root,
    "@automovie/motions",
  );
  const owner: IAutoMovieCliMotionTakeSource = parent ?? source;
  const input: IAutoMovieMotionHumanPerformance.IInput | undefined =
    owner.human[anchor.shot];
  if (!input || !Object.hasOwn(owner.human, anchor.shot))
    throw new Error(
      `take-provider: no Human source registered for shot ${anchor.shot}`,
    );
  const authoredDuration: number | undefined = owner.shots.find(
    (shot: IAutoMovieShot): boolean => shot.id === anchor.shot,
  )?.duration;
  if (source.branch === undefined) {
    const performance: AutoMovieCliMotionTake.IPerformance =
      new motions.AutoMovieMotionHumanPerformance(input);
    if (performance.end !== authoredDuration)
      throw new Error(
        `take-anchor: Human and editorial durations differ for ${anchor.shot}`,
      );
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
  const branchDuration: number | undefined = source.shots.find(
    (shot: IAutoMovieShot): boolean => shot.id === anchor.shot,
  )?.duration;
  if (
    continuation.source.end !== authoredDuration ||
    continuation.branch.end !== branchDuration
  )
    throw new Error(
      `take-anchor: Human and editorial durations differ for ${anchor.shot}`,
    );
  return {
    ...continuation,
    performanceAt: (
      seconds: number,
      entry: number = anchor.entry,
    ): AutoMovieCliMotionTake.IPerformance =>
      entry < anchor.entry || seconds < continuation.branchStart
        ? continuation.source
        : continuation.branch,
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
