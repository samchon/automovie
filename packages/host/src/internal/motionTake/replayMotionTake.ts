import type {
  IAutoMovieComposition,
  IAutoMovieConstraintError,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionTakeAnchor,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieHostMotionTake } from "../../motionTake/AutoMovieHostMotionTake";
import type { IAutoMovieHostMotionTakeSource } from "../../motionTake/IAutoMovieHostMotionTakeSource";
import { loadProductionDependency } from "../production/imports/loadProductionDependency";
import { readMotionTakeDurationFinding } from "./readMotionTakeDurationFinding";
import { readMotionTakeHumanInput } from "./readMotionTakeHumanInput";
import { selectMotionTakePerformance } from "./selectMotionTakePerformance";

/**
 * Prepare the Human owner once for reads on either side of an admitted anchor.
 * A branch retains its original runtime before the owner's continuation seam.
 */
export function replayMotionTake(
  root: string,
  source: IAutoMovieHostMotionTakeSource,
  anchor: IAutoMovieMotionTakeAnchor,
  parent?: IAutoMovieHostMotionTakeSource,
): IAutoMovieResult<
  AutoMovieHostMotionTake.IReplay,
  IAutoMovieConstraintError | IAutoMovieMotionError,
  AutoMovieHostMotionTake.IReplay | null
> {
  const owner: IAutoMovieHostMotionTakeSource = parent ?? source;
  const registered: IAutoMovieResult<
    IAutoMovieMotionHumanPerformance.IInput,
    IAutoMovieConstraintError,
    null
  > = readMotionTakeHumanInput(owner.human, anchor.shot);
  if (!registered.success) return registered;
  const input: IAutoMovieMotionHumanPerformance.IInput = registered.value;
  const motions: IMotionTakeRuntime = loadProductionDependency(
    root,
    "@automovie/motions",
  );
  if (source.branch === undefined) {
    const performance: AutoMovieHostMotionTake.IPerformance =
      new motions.AutoMovieMotionHumanPerformance(input);
    const refused: IAutoMovieConstraintError | undefined =
      readMotionTakeDurationFinding(
        anchor.shot,
        performance.end,
        owner.shots,
        "$input.source.shots",
      );
    if (refused !== undefined)
      return {
        success: false,
        value: original(performance),
        errors: [refused],
      };
    return { success: true, value: original(performance) };
  }
  if (!parent)
    throw new Error("take-provenance: branch requires its original source");

  const continuation: IAutoMovieResult<
    Required<
      Pick<AutoMovieHostMotionTake.IReplay, "source" | "branch" | "branchStart">
    >,
    IAutoMovieMotionError,
    | (Pick<AutoMovieHostMotionTake.IReplay, "source" | "branchStart"> & {
        branch: null;
      })
    | null
  > = motions.AutoMovieMotionHumanContinuation.compile(
    input,
    anchor.sourceSeconds,
    source.branch.retainedParts,
    source.branch.suffix,
  );
  if (!continuation.success) {
    const held: typeof continuation.value = continuation.value;
    return {
      ...continuation,
      value: held === null ? null : original(held.source, held.branchStart),
    };
  }
  const durations: IAutoMovieConstraintError[] = [
    readMotionTakeDurationFinding(
      anchor.shot,
      continuation.value.source.end,
      owner.shots,
      "$input.parent.shots",
    ),
    readMotionTakeDurationFinding(
      anchor.shot,
      continuation.value.branch.end,
      source.shots,
      "$input.source.shots",
    ),
  ].filter(
    (finding): finding is IAutoMovieConstraintError => finding !== undefined,
  );
  if (durations.length !== 0)
    return {
      ...continuation,
      success: false,
      value: original(
        continuation.value.source,
        continuation.value.branchStart,
      ),
      errors: durations,
    };
  return {
    ...continuation,
    value: {
      ...continuation.value,
      performanceAt: selectMotionTakePerformance({
        entry: anchor.entry,
        ...continuation.value,
      }),
    },
  };

  function original(
    performance: AutoMovieHostMotionTake.IPerformance,
    branchStart?: number,
  ): AutoMovieHostMotionTake.IReplay {
    return {
      source: performance,
      ...(branchStart === undefined ? {} : { branchStart }),
      performanceAt: (): AutoMovieHostMotionTake.IPerformance => performance,
    };
  }
}

/** Operations loaded from the installed Motions SDK beside the authoring. */
interface IMotionTakeRuntime {
  AutoMovieMotionHumanPerformance: new (
    input: IAutoMovieMotionHumanPerformance.IInput,
  ) => AutoMovieHostMotionTake.IPerformance;
  AutoMovieMotionHumanContinuation: {
    compile(
      input: IAutoMovieMotionHumanPerformance.IInput,
      sourceSeconds: number,
      retainedParts: number,
      suffix: IAutoMovieComposition,
    ): IAutoMovieResult<
      Required<
        Pick<
          AutoMovieHostMotionTake.IReplay,
          "source" | "branch" | "branchStart"
        >
      >,
      IAutoMovieMotionError,
      | (Pick<AutoMovieHostMotionTake.IReplay, "source" | "branchStart"> & {
          branch: null;
        })
      | null
    >;
  };
}
