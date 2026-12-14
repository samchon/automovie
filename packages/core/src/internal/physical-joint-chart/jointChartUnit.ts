import type {
  IAutoMoviePhysicalJointAxis,
  IAutoMovieVector3,
} from "@automovie/interface";

import { JOINT_CHART_UNIT_X } from "./JOINT_CHART_UNIT_X";
import { JOINT_CHART_UNIT_Y } from "./JOINT_CHART_UNIT_Y";
import { JOINT_CHART_UNIT_Z } from "./JOINT_CHART_UNIT_Z";

/** Read a joint-frame unit axis. */
export function jointChartUnit(
  axis: IAutoMoviePhysicalJointAxis["axis"],
): Readonly<IAutoMovieVector3> {
  return axis === "x"
    ? JOINT_CHART_UNIT_X
    : axis === "y"
      ? JOINT_CHART_UNIT_Y
      : JOINT_CHART_UNIT_Z;
}
