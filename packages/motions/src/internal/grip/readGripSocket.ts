import type { IAutoMovieMotionHumanBody, AutoMovieHumanSide, IAutoMovieVector3, IAutoMovieQuaternion } from "@automovie/interface";
import { prepareAlignHumanHandSurface } from "../hand-kinematics/prepareAlignHumanHandSurface";
import { prepareOffset as humanHandPrepareOffset } from "../hand-placement/human-hand/prepareOffset";

import { UP } from "../reference-frames/UP";
import { FORWARD } from "../reference-frames/FORWARD";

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
