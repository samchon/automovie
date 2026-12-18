import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPartEntered,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import { admitHumanEntryRequirement } from "../../action-entry/admitHumanEntryRequirement";
import { prepareEnteredBase } from "../../entry-support/prepareEnteredBase";

/**
 * Bind entry policy once. The clock and posture always belong to the reached
 * occurrence, and an entry that does not hold what the base requires is
 * refused.
 */
export function compileMotionEntry(
  props: IAutoMovieMotionHumanPartEntered["props"],
): (
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<string>,
) => IAutoMovieMotionHumanAuthoring.IPartOutcome {
  return (
    context: IAutoMovieMotionHumanActionContext,
    phases: IAutoMovieMotionHumanPhases<string>,
  ): IAutoMovieMotionHumanAuthoring.IPartOutcome => {
    if (props.require !== undefined) {
      const admitted: ReturnType<typeof admitHumanEntryRequirement> =
        admitHumanEntryRequirement(context, props.require, phases.end);
      if (!admitted.success) return admitted;
    }
    return prepareEnteredBase(context, { ...props, phases });
  };
}
