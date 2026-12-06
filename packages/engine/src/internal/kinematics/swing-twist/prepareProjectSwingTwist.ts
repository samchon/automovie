import type { IAutoMovieAngleRange, IAutoMovieJointConstraint, IAutoMoviePreparedJointRotationFrame, IAutoMovieQuaternion, IAutoMovieSwingTwistBasis, IAutoMovieSwingTwistRange, IAutoMovieVector3 } from "@automovie/interface";

import { prepareToRigAngle } from "../../joint-rom/prepareToRigAngle";
import { prepareShortestArcFrom } from "../../rotation/prepareShortestArcFrom";
import { multiply, normalize, prepareAxisAngle } from "../../rotation/quaternion";
import { prepareNearestAngleAlias } from "../../rotation/rotationOperations";
import { clamp } from "../../scalar-arithmetic/scalarArithmetic/clamp";
import { prepareReadSwingTwist } from "./prepareReadSwingTwist";
import { prepareSwingTwistDirection } from "./prepareSwingTwistDirection";
import { prepareSwingTwistRadius } from "./prepareSwingTwistRadius";
import { swingTwistBasisOf } from "./swingTwistBasisOf";

export function prepareProjectSwingTwist(
  constraint: IAutoMovieJointConstraint,
  joint: IAutoMoviePreparedJointRotationFrame,
): (
  q: IAutoMovieQuaternion,
  reading?: IAutoMovieSwingTwistRange.IReading,
) => IAutoMovieQuaternion {
  const read: (
    q: IAutoMovieQuaternion,
  ) => IAutoMovieSwingTwistRange.IReading = prepareReadSwingTwist(joint);
  const radius: (azimuth: number) => number = prepareSwingTwistRadius(joint);
  const basis: IAutoMovieSwingTwistBasis.IBasis =
    joint.swing ?? swingTwistBasisOf(joint.axes);
  const interval: IAutoMovieAngleRange = constraint.swingTwist!.twist;
  const pointed: (
    swing: number,
    azimuthDegrees: number,
  ) => IAutoMovieVector3 =
    prepareSwingTwistDirection(basis);
  const aim: (target: IAutoMovieVector3) => IAutoMovieQuaternion =
    prepareShortestArcFrom(basis.u);
  const turn: (angleDeg: number) => IAutoMovieQuaternion =
    prepareAxisAngle(basis.u);
  const rig: (clinical: number | null) => number | null =
    prepareToRigAngle(joint.frame?.twist);
  const alias: (angle: number) => number =
    prepareNearestAngleAlias(interval);
  return (
    q: IAutoMovieQuaternion,
    reading: IAutoMovieSwingTwistRange.IReading = read(q),
  ): IAutoMovieQuaternion => {
    const turned: number = alias(reading.twist);
    const twist: number = clamp(
      turned,
      interval.min,
      interval.max,
    );
    const limit: number = radius(reading.azimuth);
    if (reading.swing <= limit && twist === turned) return q;
    const swing: number = Math.min(reading.swing, limit);
    const direction: IAutoMovieVector3 =
      swing === reading.swing
        ? reading.direction
        : pointed(swing, reading.azimuth);
    return normalize(
      multiply(aim(direction), turn(rig(twist)!)),
    );
  };
}
