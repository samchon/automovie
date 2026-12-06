import type { IAutoMovieMotionHumanPerformanceState } from "@automovie/interface";
import type { IHumanCustody } from "../../prop-custody/IHumanCustody";
import { prepareReadHumanGrips } from "../prepareReadHumanGrips";
import { selectHumanCustody } from "../../prop-custody/selectHumanCustody";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";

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
