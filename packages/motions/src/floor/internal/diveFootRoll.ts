import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDive,
  IAutoMovieMotionHumanFoot,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFootHeading } from "../../internal/foot-support/humanFootHeading";
import { prepareHumanFootOffset } from "../../internal/jump/prepareHumanFootOffset";
import { dive } from "./dive";

/*
 * A foot's roll about its ball, toes down, by an angle: the foot's placement
 * turned about the axis across its heading through the ball.
 *
 * Part of `dive.plan`, which prepares it once per plan.
 * Parameter prepared: What the plan prepared for it.
 * Returns: The plan's `roll`.
 */
export function diveFootRoll(
  prepared: diveFootRoll.IPrepared,
): (side: AutoMovieHumanSide) => dive.FootRoll {
  const { feet, body, up }: diveFootRoll.IPrepared = prepared;
  return (side: AutoMovieHumanSide): dive.FootRoll => {
    const foot: IAutoMovieMotionHumanFoot.IPlacement = feet[side];
    const local: IAutoMovieVector3 = prepareHumanFootOffset(body, side, "ball")();
    const ball: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      foot.ankle,
      AutoMovieEngineQuaternion.rotateVector(foot.rotation, local),
    );
    const heading: number =
      humanFootHeading(foot.rotation) * AutoMovieEngineQuaternion.DEG2RAD;
    const along: IAutoMovieVector3 = {
      x: Math.sin(heading),
      y: 0,
      z: Math.cos(heading),
    };
    const axis: IAutoMovieVector3 = AutoMovieEngineVector3.cross(up, along);
    const turned = AutoMovieEngineQuaternion.prepareAxisAngle(axis);
    return (degrees: number): IAutoMovieMotionHumanFoot.IPlacement => {
      const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        turned(degrees),
        foot.rotation,
      );
      return {
        ankle: AutoMovieEngineVector3.subtract(
          ball,
          AutoMovieEngineQuaternion.rotateVector(rotation, local),
        ),
        rotation,
      };
    };
  };
}

/*
 * The `roll` of `dive.plan`, built from what that plan prepared.
 */
export namespace diveFootRoll {
  /*
   * What `dive.plan` prepared for its `roll`.
   */
  export interface IPrepared {
    /*
     * The `feet` `dive.plan` prepared.
     */
    feet: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanDive.IParams>["entry"]["feet"];

    /*
     * The `body` `dive.plan` prepared.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The `up` `dive.plan` prepared.
     */
    up: IAutoMovieVector3;
  }
}
