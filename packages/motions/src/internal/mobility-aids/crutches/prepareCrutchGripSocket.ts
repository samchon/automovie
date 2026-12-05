import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieVector3,
} from "@automovie/interface";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { frameBones as humanHandFrameBones } from "../../hand-placement/human-hand/frameBones";
import { prepareFrame as humanHandPrepareFrame } from "../../hand-placement/human-hand/prepareFrame";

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
    humanHandFrameBones(body, side, "grip"),
  );
  const grip: ReturnType<typeof humanHandPrepareFrame> =
    humanHandPrepareFrame(body, side, "grip");
  return (pose: IAutoMoviePose): IAutoMovieVector3 =>
    grip(read(pose)).point;
}
