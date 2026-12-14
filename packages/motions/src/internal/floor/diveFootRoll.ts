import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFoot,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { FootRoll as DiveFootRoll } from "../body-kinematics/dive/FootRoll";
import { humanFootHeading } from "../foot-support/humanFootHeading";
import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import type { IPrepared as IDiveFootRollPrepared } from "./dive-foot-roll/IPrepared";

/**
 * A foot's roll about its ball, toes down, by an angle: the foot's placement
 * turned about the axis across its heading through the ball.
 *
 * Part of `dive.plan`, which prepares it once per plan.
 * Parameter prepared: What the plan prepared for it.
 * Returns: The plan's `roll`.
 */
export function diveFootRoll(
  prepared: IDiveFootRollPrepared,
): (side: AutoMovieHumanSide) => DiveFootRoll {
  const { feet, body, up }: IDiveFootRollPrepared = prepared;
  return (side: AutoMovieHumanSide): DiveFootRoll => {
    const foot: IAutoMovieMotionHumanFoot.IPlacement = feet[side];
    const local: IAutoMovieVector3 = prepareHumanFootOffset(body, side, "ball")();
    const ball: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      foot.ankle,
      AutoMovieCoreQuaternion.rotateVector(foot.rotation, local),
    );
    const heading: number =
      humanFootHeading(foot.rotation) * AutoMovieCoreQuaternion.DEG2RAD;
    const along: IAutoMovieVector3 = {
      x: Math.sin(heading),
      y: 0,
      z: Math.cos(heading),
    };
    const axis: IAutoMovieVector3 = AutoMovieCoreVector3.cross(up, along);
    const turned = AutoMovieCoreQuaternion.prepareAxisAngle(axis);
    return (degrees: number): IAutoMovieMotionHumanFoot.IPlacement => {
      const rotation: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
        turned(degrees),
        foot.rotation,
      );
      return {
        ankle: AutoMovieCoreVector3.subtract(
          ball,
          AutoMovieCoreQuaternion.rotateVector(rotation, local),
        ),
        rotation,
      };
    };
  };
}
