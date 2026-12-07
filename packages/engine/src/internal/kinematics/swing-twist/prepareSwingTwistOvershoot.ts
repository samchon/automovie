import type {
  IAutoMovieAngleRange,
  IAutoMovieJointConstraint,
  IAutoMoviePreparedJointRotationFrame,
  IAutoMovieQuaternion,
  IAutoMovieSwingTwistRange,
} from "@automovie/interface";

import { prepareNearestAngleAlias } from "../../rotation/rotationOperations";
import { prepareReadSwingTwist } from "./prepareReadSwingTwist";
import { prepareSwingTwistRadius } from "./prepareSwingTwistRadius";

export function prepareSwingTwistOvershoot(
  constraint: IAutoMovieJointConstraint,
  joint: IAutoMoviePreparedJointRotationFrame,
): (
  q: IAutoMovieQuaternion,
  reading?: IAutoMovieSwingTwistRange.IReading,
) => number {
  const twist: IAutoMovieAngleRange = constraint.swingTwist!.twist;
  const read: (
    q: IAutoMovieQuaternion,
  ) => IAutoMovieSwingTwistRange.IReading = prepareReadSwingTwist(joint);
  const radius: (azimuth: number) => number = prepareSwingTwistRadius(joint);
  const alias: (angle: number) => number =
    prepareNearestAngleAlias(twist);
  return (
    q: IAutoMovieQuaternion,
    reading: IAutoMovieSwingTwistRange.IReading = read(q),
  ): number => {
    const turned: number = alias(reading.twist);
    return (
      Math.max(0, reading.swing - radius(reading.azimuth)) +
      Math.max(0, twist.min - turned, turned - twist.max)
    );
  };
}
