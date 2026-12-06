import type { IAutoMovieJointConstraint, IAutoMoviePreparedJointRotationFrame, IAutoMovieQuaternion, IAutoMovieSwingTwistChartPosition, IAutoMovieSwingTwistRange } from "@automovie/interface";

import { prepareNearestAngleAlias } from "../../rotation/rotationOperations";
import { RAD2DEG } from "../../rotation/quaternion/RAD2DEG";
import { prepareReadSwingTwist } from "./prepareReadSwingTwist";
import { prepareSwingTwistRadius } from "./prepareSwingTwistRadius";

export function prepareSwingTwistChart(
  constraint: IAutoMovieJointConstraint,
  joint: IAutoMoviePreparedJointRotationFrame,
): (q: IAutoMovieQuaternion) => IAutoMovieSwingTwistChartPosition {
  const read: (
    q: IAutoMovieQuaternion,
  ) => IAutoMovieSwingTwistRange.IReading = prepareReadSwingTwist(joint);
  const radius: (azimuth: number) => number = prepareSwingTwistRadius(joint);
  const alias: (angle: number) => number =
    prepareNearestAngleAlias(
      constraint.swingTwist!.twist,
    );
  return (q: IAutoMovieQuaternion): IAutoMovieSwingTwistChartPosition => {
    const reading: IAutoMovieSwingTwistRange.IReading = read(q);
    const k: number = reading.swing / radius(reading.azimuth);
    const turn: number = reading.azimuth / RAD2DEG;
    return {
      x: k * Math.cos(turn),
      y: k * Math.sin(turn),
      twist: alias(reading.twist),
    };
  };
}
