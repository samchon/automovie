import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareBaseSupport } from "../support/prepareBaseSupport";
import type { IHumanOperationTiming } from "./IHumanOperationTiming";

/** Time ordered supports by the moves between them that the compiler fits. */
export function timeHumanStances(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.ISupportStances,
): IAutoMovieResult<IHumanOperationTiming, IAutoMovieMotionError, null> {
  const fitted: ReturnType<typeof prepareBaseSupport> = prepareBaseSupport(context, props);
  if (!fitted.success) return { ...fitted, value: null };
  return {
    ...fitted,
    value: {
      seconds: fitted.value.end ?? 0,
      events: fitted.value.events,
      uses: [],
    },
  };
}
