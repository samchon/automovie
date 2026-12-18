import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IFlightRelease } from "./IFlightRelease";
import type { IFlightTakeoffWindow } from "./IFlightTakeoffWindow";
import { planFlightTakeoff } from "./planFlightTakeoff";

/**
 * Where a push leaves the body: the root and its velocity as the last foot
 * leaves, and the lowest sole point on the support, from the entered stance
 * and the takeoff's declarations alone (`planFlightTakeoff`). A flight that
 * follows the push is timed from it (`measureFlight`).
 *
 * @param window The push's start, its lowest instant when declared and the
 *   second the feet leave, action seconds.
 * @param path The takeoff's axis in the authoring tree, for refusals.
 */
export function measureFlightTakeoffRelease(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.ITakeoff<string>,
  window: IFlightTakeoffWindow,
  path: string,
): IAutoMovieResult<IFlightRelease, IAutoMovieMotionError, null> {
  const plan: ReturnType<typeof planFlightTakeoff> = planFlightTakeoff(
    context,
    props,
    window,
    path,
  );
  return plan.success ? { ...plan, value: plan.value.release } : plan;
}
