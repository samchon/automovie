import type {
  IAutoMoviePhysicalJointAxis,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { multiply } from "../rotation/quaternion/multiply";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import type { IJointChartAxis } from "./IJointChartAxis";
import { jointChartUnit } from "./jointChartUnit";
import { prepareJointChartTurn } from "./prepareJointChartTurn";

/** Prepare the chart axes' joint-frame directions at a rotation's angles. */
export function prepareJointChartDirections(
  order: readonly IAutoMoviePhysicalJointAxis["axis"][],
): (values: readonly number[]) => IAutoMovieVector3[] {
  const axes: readonly IJointChartAxis[] = order.map(
    (axis: IAutoMoviePhysicalJointAxis["axis"]): IJointChartAxis => ({
      unit: jointChartUnit(axis),
      turn: prepareJointChartTurn(axis),
    }),
  );
  return (values: readonly number[]): IAutoMovieVector3[] => {
    const result: IAutoMovieVector3[] = [];
    let q: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
    for (let at: number = 0; at < axes.length; at++) {
      const axis: IJointChartAxis = axes[at]!;
      result.push(rotateVector(q, axis.unit));
      q = multiply(q, axis.turn(values[at]!));
    }
    return result;
  };
}
