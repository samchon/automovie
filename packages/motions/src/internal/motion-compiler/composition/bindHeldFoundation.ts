import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";

import type { baseLie } from "../../base/baseLie";
import type { prepareEnteredStandingBase } from "./prepareEnteredStandingBase";

/** Both admitted entry operations consume just the selected phase handle. */
export function bindHeldFoundation(
  prepare: typeof baseLie | typeof prepareEnteredStandingBase,
): (
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<string>,
) => ReturnType<typeof prepare> {
  return (
    context: IAutoMovieMotionHumanActionContext,
    phases: IAutoMovieMotionHumanPhases<string>,
  ): ReturnType<typeof prepare> => prepare(context, { phases });
}
