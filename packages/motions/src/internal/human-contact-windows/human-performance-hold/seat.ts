import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { solveHumanHoldSeat } from "../../assisted-transitions/solveHumanHoldSeat";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";

/**
 * The offset a span holds its prop at from its carrier, kept from the span's
 * start: the performance solves it once for every span, in film order, when
 * it is prepared (`IAutoMovieMotionHumanPerformanceState.IGrip.offset`).
 *
 * @param self The performance's state.
 * @param subject The prop.
 * @param grips The prop's spans in film order.
 * @param w The span.
 * @returns The prop's frame in the carrier's frame.
 */
export function seat(
  self: IHumanPerformanceState,
  subject: string,
  grips: readonly IAutoMovieMotionHumanPerformanceState.IGrip[],
  w: IAutoMovieMotionHumanPerformanceState.IGrip,
  flightEndpoint?: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  return solveHumanHoldSeat({
    state: self,
    prop: subject,
    grips,
    grip: w,
    ...(flightEndpoint === undefined ? {} : { flightEndpoint }),
    time: w.start,
    path: [],
  });
}
