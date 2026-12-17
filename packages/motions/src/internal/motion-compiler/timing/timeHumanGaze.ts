import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLook,
  IAutoMovieMotionHumanPartLookAt,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanGazePreparation } from "../../gaze/IHumanGazePreparation";
import { prepareHumanGazeRequest } from "../../gaze/prepareHumanGazeRequest";
import { prepareHumanGazeShift } from "../../gaze/prepareHumanGazeShift";
import type { IHumanOperationTiming } from "./IHumanOperationTiming";

/**
 * Time a look from the entry posture onto its target.
 *
 * The eyes are on it at `gazeOn`. The look settles with the last of the eyes,
 * the head and the trunk, and a cue starts the head and the trunk after the
 * eyes.
 */
export function timeHumanGaze(
  context: IAutoMovieMotionHumanActionContext,
  props: Pick<
    IAutoMovieMotionHumanPartLookAt["props"],
    "target" | "recruit" | "cue"
  >,
): IAutoMovieResult<IHumanOperationTiming, IAutoMovieMotionError, null> {
  const read: IHumanGazePreparation = prepareHumanGazeRequest(
    context,
    props.recruit ?? "auto",
    props.cue !== undefined,
  );
  const shift: ReturnType<ReturnType<typeof prepareHumanGazeShift>> =
    prepareHumanGazeShift(context, props, read)(0);
  if (!shift.success) return shift;
  const { eyes, head, trunk }: IAutoMovieMotionHumanLook.IMeasured =
    shift.value.measured;
  const seconds: number = Math.max(
    eyes,
    head > 0 ? head + read.lag : 0,
    trunk > 0 ? trunk + read.lag : 0,
  );
  return {
    ...shift,
    value: {
      seconds,
      events: [
        { name: "gazeOn", time: eyes },
        { name: "settled", time: seconds },
      ],
      uses: [],
    },
  };
}
