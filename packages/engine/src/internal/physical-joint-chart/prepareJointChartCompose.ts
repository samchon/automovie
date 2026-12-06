import type {
  IAutoMoviePhysicalJointAxis,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { multiply } from "../rotation/quaternion/multiply";
import { prepareJointChartTurn } from "./prepareJointChartTurn";

/** Prepare the rotation `R_order[0] R_order[1] R_order[2]` of three angles. */
export function prepareJointChartCompose(
  order: readonly IAutoMoviePhysicalJointAxis["axis"][],
): (values: readonly number[]) => IAutoMovieQuaternion {
  const turns: readonly ((angle: number) => IAutoMovieQuaternion)[] = order.map(
    prepareJointChartTurn,
  );
  return (values: readonly number[]): IAutoMovieQuaternion =>
    turns.reduce(
      (
        q: IAutoMovieQuaternion,
        turn: (angle: number) => IAutoMovieQuaternion,
        at: number,
      ): IAutoMovieQuaternion => multiply(q, turn(values[at]!)),
      { x: 0, y: 0, z: 0, w: 1 },
    );
}
