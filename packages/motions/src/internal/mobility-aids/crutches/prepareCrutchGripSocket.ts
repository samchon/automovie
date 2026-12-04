import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";
import { HumanHand } from "../../../posture/internal/HumanHand";
import { preparePoseBones } from "../../../posture/internal/preparePoseBones";

/*
 * A hand's grip socket on a pose, world metres.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Returns: The reader of the grip socket's world point, from a pose.
 */
export function prepareCrutchGripSocket(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (pose: IAutoMoviePose) => IAutoMovieVector3 {
  const read: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    HumanHand.frameBones(body, side, "grip"),
  );
  const grip: ReturnType<typeof HumanHand.prepareFrame> =
    HumanHand.prepareFrame(body, side, "grip");
  return (pose: IAutoMoviePose): IAutoMovieVector3 =>
    grip(read(pose)).point;
}
