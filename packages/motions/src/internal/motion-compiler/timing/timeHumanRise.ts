import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieResult,
} from "@automovie/interface";

import { floor } from "../../carrier-support/human-support-frame/floor";
import { riseSeatOff } from "../../floor-support/recovery/riseSeatOff";
import { descent } from "../../seated-placement/seated-trajectory/descent";
import { RATIO } from "../../seated-placement/seated/RATIO";
import { popliteal } from "../../seated-placement/seated/popliteal";
import { prepareSocket } from "../../seated-placement/seated/prepareSocket";
import type { IHumanOperationTiming } from "./IHumanOperationTiming";

/**
 * Time a rise from the seat the body enters on.
 *
 * The seat's height over this body's popliteal height sets the seconds, as it
 * does for the descent onto the same seat.
 */
export function timeHumanRise(
  context: IAutoMovieMotionHumanActionContext,
): IAutoMovieResult<IHumanOperationTiming, IAutoMovieMotionError, null> {
  const { body, entry } = context;
  const ratio: number =
    entry.base.kind === "seated"
      ? (prepareSocket(body)(entry.posture).y - floor(body, entry)) /
        popliteal(body)
      : 1;
  const seconds: number =
    descent(Math.min(ratio, RATIO[1])) * (context.tempo ?? 1);
  return {
    success: true,
    value: {
      seconds,
      events: [
        { name: "seatOff", time: riseSeatOff(1) * seconds },
        { name: "standing", time: seconds },
      ],
      uses: [],
    },
  };
}
