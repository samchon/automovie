import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareAlignHumanHandSurface } from "../hand-kinematics/prepareAlignHumanHandSurface";
import { FORWARD } from "../reference-frames/FORWARD";
import { ALONG } from "./ALONG";
import type { IArm } from "./IArm";
import type { IPlace } from "./IPlace";
import { basis } from "./basis";
import { square } from "./square";

/**
 * A palm laid on the front of another upper arm, fingers round its outside,
 * `ALONG` of the way from its shoulder to its elbow moved toward the elbow by
 * a shift, within the upper arm. The palm socket stands back by the depth
 * of its supporting skin, in metres.
 */
export function preparePlace(
  arm: IArm,
  other: IArm,
  shoulder: IAutoMovieVector3,
  shift: number,
  pad: number = 0,
): (elbow: IAutoMovieVector3) => IPlace {
  const align: ReturnType<typeof prepareAlignHumanHandSurface> =
    prepareAlignHumanHandSurface(arm.palm);
  return (elbow: IAutoMovieVector3): IPlace => {
    const span: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      elbow,
      shoulder,
    );
    const length: number = AutoMovieCoreVector3.length(span);
    const axis: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
      span,
      1 / length,
    );
    const front: IAutoMovieVector3 = square(FORWARD, axis);
    const fingers: IAutoMovieVector3 = square(other.outward, front);
    const along: number = Math.max(0, Math.min(length, ALONG * length + shift));
    return {
      point: AutoMovieCoreVector3.addScaled(
        AutoMovieCoreVector3.addScaled(shoulder, axis, along),
        front,
        other.radius + pad,
      ),
      frame: basis(front, fingers),
      // The hand turned as the reaching command lays it on the frame
      // (`motionHumanReachTrajectory`): a contact turns the frame half a turn
      // about +Z, so the palm's normal runs into the skin, against +Y, and the
      // fingers along +Z.
      hand: align({
        normal: AutoMovieCoreVector3.scale(front, -1),
        forward: fingers,
      }),
    };
  };
}
