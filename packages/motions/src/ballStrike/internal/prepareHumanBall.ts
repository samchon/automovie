import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

import { HumanBall } from "./HumanBall";

/*
 * Prepare the ball a prop is: its grip admitted once, the ball read at a time.
 * Parameter context: The action's context.
 * Parameter subject: The ball's prop subject.
 * Parameter axis: The parameter the ball was named by, for a refusal.
 * Returns: Its centre and radius at a time t.
 * When the prop declares no `grip` or that grip no
 * aperture.
 */
export function prepareHumanBall(
  context: Pick<IAutoMovieMotionHumanActionContext, "prop">,
  subject: string,
  axis: string,
): (t: number) => HumanBall.IBall {
  const read: IAutoMovieMotionHumanPropReader = context.prop(subject);
  const placed: HumanBall.IPlaced = HumanBall.preparePlaced(read.prop, axis);
  return (t: number): HumanBall.IBall => placed.read(read.frame(t));
}
