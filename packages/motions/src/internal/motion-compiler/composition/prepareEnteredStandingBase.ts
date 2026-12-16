import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { admitStandingEntry } from "../../entry-support/admitStandingEntry";
import { prepareEnteredBase } from "../../entry-support/prepareEnteredBase";

/** Admit the entry before computing support. A carrier already supplies this proof. */
export function prepareEnteredStandingBase(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IEntered,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const admitted: ReturnType<typeof admitStandingEntry> = context.carrier === undefined
    ? admitStandingEntry(context)
    : { success: true, value: undefined };
  if (!admitted.success) return admitted;
  return { ...admitted, value: prepareEnteredBase(context, props) };
}
