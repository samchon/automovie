import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareAlignHumanHandSurface } from "../hand-kinematics/prepareAlignHumanHandSurface";
import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";
import { FORWARD } from "../reference-frames/FORWARD";
import { UP } from "../reference-frames/UP";

/** The grip socket and its normal-and-forward turn in the hand's rest frame. */
export function readGripSocket(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): { point: IAutoMovieVector3; aligned: IAutoMovieQuaternion } {
  const socket = humanHandPrepareOffset(body, side, "grip")();
  return {
    point: socket.point,
    aligned: prepareAlignHumanHandSurface({ normal: UP, forward: FORWARD })(
      socket,
    ),
  };
}
