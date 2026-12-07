import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanHandFrame } from "../../../authoring/AutoMovieMotionHumanHandFrame";
import { humanTimingSeconds } from "../../human-reaction/balance/humanTimingSeconds";
import { humanTimingTransport } from "../../partner-contact/humanTimingTransport";
import {
  prepareHumanClosedCollarRemovalCourse as course,
} from "../hands/prepareHumanClosedCollarRemovalCourse";
import type { HumanThreadInput } from "./HumanThreadInput";
import type {
  IHumanClosedCollarRemovalCourse as IRemovalCourse,
} from "./IHumanClosedCollarRemovalCourse";
import type { IHumanThreadMeasure } from "./IHumanThreadMeasure";

/** Time the approach and axial lift of the collar from its displayed seat. */
export function measureHumanReachRemoveClosedCollar(
  context: IAutoMovieMotionHumanActionContext,
  props: HumanThreadInput,
): IHumanThreadMeasure {
  const route: IRemovalCourse = course(context, props);
  const entered: IAutoMovieVector3 = AutoMovieMotionHumanHandFrame.prepareOfPose(
    context.body, props.held!.hand, "grip",
  )(context.entry.pose).point;
  const opening: number = humanTimingTransport(
    AutoMovieEngineVector3.distance(entered, route.handle),
  );
  const clear: number = opening + humanTimingTransport(
    AutoMovieEngineVector3.distance(route.seated.position, route.raised.position),
  );
  return { opening, clear, end: clear + humanTimingSeconds("brief") };
}
