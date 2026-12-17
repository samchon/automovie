import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartEntered,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { prepareEnteredBase } from "../../entry-support/prepareEnteredBase";

/** Bind entry policy once. The clock and posture always belong to the reached occurrence. */
export function compileMotionEntry(
  props: IAutoMovieMotionHumanPartEntered["props"],
): (
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<string>,
) => IAutoMovieMotionHumanPreparedPart {
  return (
    context: IAutoMovieMotionHumanActionContext,
    phases: IAutoMovieMotionHumanPhases<string>,
  ): IAutoMovieMotionHumanPreparedPart => prepareEnteredBase(context, {
    ...props,
    phases,
  });
}
