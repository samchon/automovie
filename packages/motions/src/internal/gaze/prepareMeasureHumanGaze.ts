import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLook,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import type { IHumanGazePreparation as IGaze } from "./IHumanGazePreparation";
import { prepareHumanGazeRequest as gaze } from "./prepareHumanGazeRequest";
import { prepareHumanGazeShift as prepareShift } from "./prepareHumanGazeShift";

/** Bind the entry measurements for the recruited gaze turn. */
export function prepareMeasureHumanGaze(
  context: IAutoMovieMotionHumanActionContext,
  props: Pick<
    IAutoMovieMotionHumanLook.IMeasure,
    "target" | "recruit" | "cue"
  >,
): (
  t: number,
  posture?: IAutoMovieMotionHumanPosture,
) => IAutoMovieMotionHumanLook.IMeasured {
  const cued: boolean = props.cue !== undefined;
  const read: IGaze = gaze(context, props.recruit ?? "auto", cued);
  const shift: ReturnType<typeof prepareShift> = prepareShift(
    context,
    props,
    read,
  );
  return (
    t: number,
    posture?: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanLook.IMeasured => {
    const measured: IAutoMovieMotionHumanLook.IMeasured = shift(
      t,
      posture,
    ).measured;
    if (!cued) return measured;
    // A cued head and trunk start after the eyes, as `at` starts them.
    return {
      ...measured,
      head: measured.head > 0 ? measured.head + read.lag : 0,
      trunk: measured.trunk > 0 ? measured.trunk + read.lag : 0,
    };
  };
}
