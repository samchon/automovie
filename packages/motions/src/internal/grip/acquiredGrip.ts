import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanHand,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IGrasp } from "./IGrasp";
import type { readGripSocket } from "./readGripSocket";

/** Bind an acquisition's whole displayed wrist frame to its prop site. */
export function acquiredGrip(
  grasp: IGrasp,
  site: IAutoMovieMotionFrameTargetSite,
  local: (frame: IAutoMovieRigidTransform) => IAutoMovieRigidTransform,
  rest: ReturnType<typeof readGripSocket>,
  wrist: IAutoMovieMotionHumanHand.IWrist,
  fingers: IGrasp["fingers"],
): IGrasp {
  const socket: IAutoMovieRigidTransform = {
    position: AutoMovieEngineVector3.add(
      wrist.point,
      AutoMovieEngineQuaternion.rotateVector(wrist.rotation, rest.point),
    ),
    rotation: AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(wrist.rotation, rest.aligned),
    ),
  };
  const approach = grasp.goal.approach;
  return {
    ...grasp,
    hand: wrist.rotation,
    fingers,
    socket,
    goal: {
      ...grasp.goal,
      target: { type: "offset", of: site, transform: local(socket) },
      ...(approach === undefined || grasp.socket === undefined
        ? {}
        : {
            approach: AutoMovieEngineQuaternion.rotateVector(
              AutoMovieEngineQuaternion.multiply(
                AutoMovieEngineQuaternion.inverse(socket.rotation),
                grasp.socket.rotation,
              ),
              approach,
            ),
          }),
    },
  };
}
