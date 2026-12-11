import type {
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanGrip,
  IAutoMovieResult,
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
): IAutoMovieResult<IAutoMovieMotionContactFreedom, IAutoMovieMotionError, null> {
  const subject: ReturnType<typeof propOf> = propOf(props.target, context.offset);
  if (!subject.success) return subject;
  // The freedom is in the closed hand's frame, where it is the same at every
  // second, so the grip at the action's start is read.
  const held: ReturnType<typeof prepareHumanGripOnAt> =
    prepareHumanGripOnAt(context, context.body, {
      subject: subject.value,
      affordance: props.target.site,
      side: props.side,
      ...(props.grip === undefined ? {} : { kind: props.grip }),
      bend: { x: 0, y: 0, z: 0 },
    }, context.offset);
  if (!held.success) return held;
  return { ...held, value: held.value(0).goal.freedom ?? { type: "fixed" } };
}
