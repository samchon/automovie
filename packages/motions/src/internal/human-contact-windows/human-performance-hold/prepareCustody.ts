import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";

import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import type { IHumanCustody } from "../../prop-custody/IHumanCustody";
import { selectHumanCustody } from "../../prop-custody/selectHumanCustody";
import { prepareReadHumanGrips } from "../prepareReadHumanGrips";

/** Read custody before or after the schedule publishes its fixed grip spans. */
export function prepareCustody(
  self: IHumanPerformanceState,
  subject: string,
  state: IAutoMovieMotionHumanPerformanceState.IPropState | undefined,
): (t: number) => IHumanCustody {
  const grips: ReturnType<typeof prepareReadHumanGrips> = prepareReadHumanGrips(
    self,
    subject,
  );
  return (t: number): IHumanCustody =>
    state?.custody?.(t, false) ?? selectHumanCustody(grips(), t, false);
}
