import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanBend";
import { prepareOffset as humanHandPrepareOffset } from "../../hand-placement/human-hand/prepareOffset";
import { prepareRotation } from "../../hand-placement/human-hand/prepareRotation";
import { prepareHumanFramePoint } from "../../reference-frames/prepareHumanFramePoint";

/**
 * The bearing wrist that puts the body's flat palm on an armrest, palm down
 * and fingers along the seat's yaw, in world metres and degrees.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter rest: The armrest's point, world metres.
 * Parameter yaw: The seat's heading, degrees.
 * Returns: From the posture with its legs placed, the arm's goal.
 */
export function prepareArmrest(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  rest: IAutoMovieVector3,
  yaw: number,
): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieHumanLimbGoal {
  const rotation: IAutoMovieQuaternion = prepareRotation(side)({
    fingers: prepareHumanFramePoint({
      origin: { x: 0, y: 0, z: 0 },
      yaw,
    })({ x: 0, y: 0, z: 1 }),
    palm: { x: 0, y: -1, z: 0 },
  });
  // The stated rest is beneath the wrist. The palm plane extends from
  // its centre back under the carpus to the bearing heel of the hand.
  const palm: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    rotation,
    humanHandPrepareOffset(body, side, "palm", "flat")().point,
  );
  const underside: IAutoMovieVector3 = { x: 0, y: Math.min(0, palm.y), z: 0 };
  const point: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    rest,
    underside,
  );
  const contact: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    AutoMovieCoreQuaternion.inverse(rotation),
    underside,
  );
  const hang: ReturnType<typeof AutoMovieMotionHumanBend.prepareHang> =
    AutoMovieMotionHumanBend.prepareHang(body, side, 0.2);
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieHumanLimbGoal => ({
    point,
    contact,
    rotation,
    bend: hang(posture),
    planted: true,
  });
}
