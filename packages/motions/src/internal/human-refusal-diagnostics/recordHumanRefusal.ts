import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanRefusal,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import { toHumanMotionError } from "./toHumanMotionError";

/** Record during preparation; a reader without a collector propagates the refusal. */
export function recordHumanRefusal(
  state: Pick<IHumanPerformanceState, "diagnostics">,
  refusal: IAutoMovieMotionHumanRefusal,
  filmTime?: number,
  point?: IAutoMovieVector3,
  severity?: IAutoMovieMotionError["severity"],
): void {
  if (state.diagnostics === undefined || refusal.structural === true)
    throw refusal;
  state.diagnostics.push(toHumanMotionError(refusal, filmTime, point, severity));
}
