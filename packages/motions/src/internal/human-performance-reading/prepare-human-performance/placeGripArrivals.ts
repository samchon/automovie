import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { solveHumanHoldArrival } from "../../human-contact-windows/solveHumanHoldArrival";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";

/** Place each exact set-down at the socket the receiving grip declares. */
export function placeGripArrivals(
  self: IHumanPerformanceState,
  prop: string,
  grips: readonly IAutoMovieMotionHumanPerformanceState.IGrip[],
): void {
  for (const grip of grips) {
    const arrives: IAutoMovieRigidTransform | undefined = solveHumanHoldArrival(
      {
        state: self,
        prop,
        grips,
        grip,
        time: grip.end,
        path: [],
      },
    );
    if (arrives !== undefined) grip.arrives = arrives;
  }
}
