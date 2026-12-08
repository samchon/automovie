import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import { prepareReadHumanGrips } from "../prepareReadHumanGrips";

/** Match a placed carrying hand's closure, independently of pose ownership. */
export function prepareGripClosure(
  self: IHumanPerformanceState,
  prop: string,
): (subject: string, t: number) => boolean {
  const grips: ReturnType<typeof prepareReadHumanGrips> =
    prepareReadHumanGrips(self, prop);
  return (subject: string, t: number): boolean =>
    grips().some(
      (grip: IAutoMovieMotionHumanPerformanceState.IGrip): boolean =>
        grip.subject === subject &&
        grip.bone === undefined &&
        grip.mount === undefined &&
        Math.abs(grip.start - t) <= 1e-9,
    );
}
