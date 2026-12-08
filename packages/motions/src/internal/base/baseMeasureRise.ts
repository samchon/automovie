import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
} from "@automovie/interface";

import { floor as humanSupportFrameFloor } from "../carrier-support/human-support-frame/floor";
import { riseSeatOff } from "../floor-support/recovery/riseSeatOff";
import { motionManner } from "../phase-clock/motionManner";
import { descent as seatedTrajectoryDescent } from "../seated-placement/seated-trajectory/descent";
import { RATIO as SEATED_RATIO } from "../seated-placement/seated/RATIO";
import { popliteal as seatedPopliteal } from "../seated-placement/seated/popliteal";
import { prepareSocket as seatedPrepareSocket } from "../seated-placement/seated/prepareSocket";

/**
 * Read how long standing up from a seat takes for this body.
 */
export function baseMeasureRise(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IMeasureManner,
): IAutoMovieMotionHumanBase.IRiseMeasure {
  const { body, entry } = context;
  const ratio: number =
    entry.base.kind === "seated"
      ? (seatedPrepareSocket(body)(entry.posture).y -
          humanSupportFrameFloor(body, entry)) /
        seatedPopliteal(body)
      : 1;
  const duration: number = seatedTrajectoryDescent(
    Math.min(ratio, SEATED_RATIO[1]),
  );
  return {
    rise: duration * motionManner(context, props.manner).tempo,
    seatOff: riseSeatOff(1),
  };
}
