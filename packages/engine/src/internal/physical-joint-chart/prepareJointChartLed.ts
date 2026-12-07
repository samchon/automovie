import type {
  IAutoMoviePhysicalJointAxis,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { multiply } from "../rotation/quaternion/multiply";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { cross } from "../vectors/vector3/cross";
import { dot } from "../vectors/vector3/dot";
import { jointChartUnit } from "./jointChartUnit";
import { prepareJointChartTurn } from "./prepareJointChartTurn";
import { wrapJointChartAngle } from "./wrapJointChartAngle";

/**
 * Prepare a rotation's angles on the family its free trailing axes span, the
 * `locked` leading angles zero, by swing-twist decomposition (Dobrowolski
 * 2015).
 */
export function prepareJointChartLed(
  order: readonly IAutoMoviePhysicalJointAxis["axis"][],
  locked: number,
): (rotation: IAutoMovieQuaternion) => number[] {
  const k: IAutoMoviePhysicalJointAxis["axis"] = order[2]!;
  const twist: (rest: IAutoMovieQuaternion) => number =
    k === "x"
      ? (rest: IAutoMovieQuaternion): number =>
          wrapJointChartAngle(2 * Math.atan2(rest.x, rest.w))
      : k === "y"
        ? (rest: IAutoMovieQuaternion): number =>
            wrapJointChartAngle(2 * Math.atan2(rest.y, rest.w))
        : (rest: IAutoMovieQuaternion): number =>
            wrapJointChartAngle(2 * Math.atan2(rest.z, rest.w));
  if (locked !== 1)
    return (rotation: IAutoMovieQuaternion): number[] => [
      0,
      0,
      twist(rotation),
    ];
  const j: IAutoMoviePhysicalJointAxis["axis"] = order[1]!;
  const along: Readonly<IAutoMovieVector3> = jointChartUnit(k);
  const side: IAutoMovieVector3 = cross(jointChartUnit(j), along);
  const turn: (angle: number) => IAutoMovieQuaternion = prepareJointChartTurn(
    j,
  );
  return (rotation: IAutoMovieQuaternion): number[] => {
    const aimed: IAutoMovieVector3 = rotateVector(rotation, along);
    const swing: number = Math.atan2(dot(aimed, side), dot(aimed, along));
    return [0, swing, twist(multiply(turn(-swing), rotation))];
  };
}
