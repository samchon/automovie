import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { prepareHumanFlightTakeoff } from "../jump/prepareHumanFlightTakeoff";
import { compileTakeoffComposition } from "../motion-compiler/composition/compileTakeoffComposition";

/**
 * Place a push on the clock determined by the flight that follows it.
 *
 * AutoMovie 23f45cfe81, prepareHumanFlightTakeoff and
 * prepareHumanFlightOneFootSupport, store the released pose separately
 * from the push. Only that hold changes length. Contact shares encode
 * absolute seconds against the original duration.
 */
export function flightPrepareTakeoff<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.ITakeoff<Instant>,
): IAutoMovieResult<IAutoMovieMotionHumanFlight.IPreparedTakeoff, IAutoMovieMotionError, null> {
  const push: ReturnType<typeof prepareHumanFlightTakeoff<Instant>> =
    prepareHumanFlightTakeoff(context, props);
  if (!push.success) return push;
  const release: number = push.value.events[0]!.time;
  const original: number = props.phases.end;
  if (release === original)
    return refuseHumanMotion({
      kind: "parameter", axis: "time", value: release,
      reason: "the takeoff needs a release pose for the following flight",
      fix: "leave a flight interval after the push on the initial clock",
    }, context.offset + release);
  const value: IAutoMovieMotionHumanFlight.IPreparedTakeoff = {
    part: push.value,
    compose: compileTakeoffComposition(context, push, original, release),
  };
  return { ...push, value };
}
