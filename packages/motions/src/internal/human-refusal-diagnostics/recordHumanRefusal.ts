import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanRefusal,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import { HumanMotionRefusals } from "./HumanMotionRefusals";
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
  if (refusal instanceof HumanMotionRefusals) {
    for (const finding of refusal.findings)
      state.diagnostics.push(toHumanMotionError(finding.refusal, finding.time ?? filmTime, finding.point ?? point, severity));
    return;
  }
  state.diagnostics.push(toHumanMotionError(refusal, filmTime, point, severity));
}
