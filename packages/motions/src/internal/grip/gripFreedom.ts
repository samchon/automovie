import type {
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGrip,
} from "@automovie/interface";

import { prepareHumanGripOnAt } from "../grasp/prepareHumanGripOnAt";
import { propOf } from "./propOf";

/**
 * The turns, and slides, a hand gripping a prop's affordance may take without
 * breaking its hold, read from the affordance alone.
 */
export function gripFreedom(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanGrip.IFreedom,
): IAutoMovieMotionContactFreedom {
  const subject: string = propOf(props.target);
  // The freedom is in the closed hand's frame, where it is the same at every
  // second, so the grip at the action's start is read.
  return (
    prepareHumanGripOnAt(context, context.body, {
      subject,
      affordance: props.target.site,
      side: props.side,
      ...(props.grip === undefined ? {} : { kind: props.grip }),
      bend: { x: 0, y: 0, z: 0 },
    })(0).goal.freedom ?? { type: "fixed" }
  );
}
