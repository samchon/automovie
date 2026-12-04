import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import type { IHumanLegKeys } from "../prepared-tracks/IHumanLegKeys";
import { prepareHumanCurve } from "../../compose/prepared/prepareHumanCurve";

/*
 * A leg's angle kept as it entered, or brought to 0 by the settling second.
 */
export function settleHumanLegAngle(
  value: number,
  props: IHumanLegKeys,
): IAutoMovieMotionHumanPreparedCurve {
  return prepareHumanCurve({
    type: "scalar",
    keys:
      props.settled === undefined
        ? [{ type: "stop", time: props.start, value }]
        : [
            { type: "stop", time: props.start, value },
            { type: "stop", time: props.settled, value: 0 },
          ],
  });
}
