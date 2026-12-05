import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";
import type { IBall as IHumanBallBall } from "./human-ball/IBall";
import type { IPlaced as IHumanBallPlaced } from "./human-ball/IPlaced";
import { preparePlaced as humanBallPreparePlaced } from "./human-ball/preparePlaced";

/**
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
): (t: number) => IHumanBallBall {
  const read: IAutoMovieMotionHumanPropReader = context.prop(subject);
  const placed: IHumanBallPlaced = humanBallPreparePlaced(read.prop, axis);
  return (t: number): IHumanBallBall => placed.read(read.frame(t));
}
