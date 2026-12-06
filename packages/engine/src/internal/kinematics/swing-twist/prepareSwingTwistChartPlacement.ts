import type { IAutoMoviePreparedJointRotationFrame, IAutoMovieSwingTwistChartPosition, IAutoMovieQuaternion, IAutoMovieSwingTwistBasis, IAutoMovieVector3 } from "@automovie/interface";
import { prepareShortestArcFrom } from "../../rotation/prepareShortestArcFrom";
import { multiply, normalize, prepareAxisAngle } from "../../rotation/quaternion";
import { prepareToRigAngle } from "../../joint-rom/prepareToRigAngle";
import type { IRadius } from "./IRadius";
import { prepareSwingTwistDirection } from "./prepareSwingTwistDirection";
import { RAD2DEG } from "../../rotation/quaternion/RAD2DEG";

/**
 * Prepare one unchanged joint and its region's radius for the rotation of a
 * disc coordinate and a twist.
 */
export function prepareSwingTwistChartPlacement(
  joint: IAutoMoviePreparedJointRotationFrame,
  radius: IRadius,
): (place: IAutoMovieSwingTwistChartPosition) => IAutoMovieQuaternion {
  const basis: IAutoMovieSwingTwistBasis.IBasis = joint.swing;
  const aim: (target: IAutoMovieVector3) => IAutoMovieQuaternion =
    prepareShortestArcFrom(basis.u);
  const turn: (angleDeg: number) => IAutoMovieQuaternion =
    prepareAxisAngle(basis.u);
  const direction: (
    swing: number,
    azimuthDegrees: number,
  ) => IAutoMovieVector3 =
    prepareSwingTwistDirection(basis);
  const rigTwist: (clinical: number | null) => number | null =
    prepareToRigAngle(joint.frame?.twist);
  return (place: IAutoMovieSwingTwistChartPosition): IAutoMovieQuaternion => {
    const k: number = Math.hypot(place.x, place.y);
    const azimuth: number =
      k > 1e-12
        ? Math.atan2(place.y, place.x) * RAD2DEG
        : 0;
    const aimed: IAutoMovieQuaternion = aim(
      direction(k * radius(azimuth), azimuth),
    );
    const angle: number = rigTwist(place.twist)!;
    return normalize(
      multiply(aimed, turn(angle)),
    );
  };
}
