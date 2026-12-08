import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

import { prepareCustodyShare } from "../../../prepared-tracks/prepareCustodyShare";
import { ORIGIN } from "../../../reference-frames/ORIGIN";
import { prepareHumanReachHelmetCapture } from "../prepareHumanReachHelmetCapture";

/** Start the rigid course exactly where the two fitted hands take the shell. */
export function removeHelmet<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IOverHead<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const route: ReturnType<typeof prepareHumanReachHelmetCapture> =
    prepareHumanReachHelmetCapture(context, props);
  const bearing: IAutoMovieMotionHumanPreparedPart = prepareCustodyShare(
    context,
    {
      phases: props.phases,
      prop: props.prop,
      frame: { type: "world", transform: ORIGIN },
      holders: [
        { side: "left", site: route.brace.id, start: props.times.placed },
        { side: "right", site: route.hold.id, start: props.times.placed },
      ],
      path: [
        { time: props.times.placed, pose: route.seated },
        { time: props.times.lifted, pose: route.raised },
      ],
    },
    route,
  );
  return {
    ...bearing,
    events: [
      { name: "capture", time: route.capture },
      { name: "lifted", time: route.lifted },
      { name: "carried", time: route.carried },
    ],
  };
}
