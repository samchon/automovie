import type {
  IAutoMovieAngleRange,
  IAutoMovieJointConstraint,
  IAutoMoviePreparedJointRotationFrame,
  IAutoMovieQuaternion,
  IAutoMovieSwingTwistRange,
} from "@automovie/interface";

import { prepareReadSwingTwist } from "../kinematics/swing-twist/prepareReadSwingTwist";
import { prepareSwingTwistRadius } from "../kinematics/swing-twist/prepareSwingTwistRadius";
import { prepareNearestAngleAlias } from "../rotation/rotationOperations";
import type { IRomGate } from "./IRomGate";
import type { IRomReport } from "./IRomReport";
import { SWING_TWIST_EDGE } from "./SWING_TWIST_EDGE";

/*
 * Prepare a swing-twist gate's faults of one rotation on the range's own frame:
 * the swing past its reach, then the twist past its interval.
 */
export function prepareGate(
  swingTwist: NonNullable<IAutoMovieJointConstraint["swingTwist"]>,
  range: IAutoMoviePreparedJointRotationFrame,
): IRomGate {
  const read: (
    q: IAutoMovieQuaternion,
  ) => IAutoMovieSwingTwistRange.IReading =
    prepareReadSwingTwist(range);
  const radius: (azimuth: number) => number =
    prepareSwingTwistRadius(range);
  const twist: IAutoMovieAngleRange = swingTwist.twist;
  const alias: (angle: number) => number =
    prepareNearestAngleAlias(twist);
  return (
    rotation: IAutoMovieQuaternion,
    report: IRomReport,
  ): void => {
    const reading: IAutoMovieSwingTwistRange.IReading = read(rotation);
    const reach: number = radius(reading.azimuth);
    const swingExcess: number = Math.max(0, reading.swing - reach);
    const turned: number = alias(reading.twist);
    const twistExcess: number = Math.max(
      0,
      twist.min - turned,
      turned - twist.max,
    );
    // Use the same boundary as clamping, including the rotation's round trip.
    if (swingExcess + twistExcess <= SWING_TWIST_EDGE) return;
    if (swingExcess > 0) report("swing", reading.swing, swingExcess);
    if (twistExcess > 0) report("twist", turned, twistExcess);
  };
}
