import type { IAutoMoviePhysicalJoint } from "@automovie/interface";

import type { AutoMovieEngineXpbdJoint } from "../../physics/AutoMovieEngineXpbdJoint";
import { prepareJointChartCompose } from "../physical-joint-chart/prepareJointChartCompose";
import { prepareJointChartDirections } from "../physical-joint-chart/prepareJointChartDirections";
import { prepareJointChartNearest } from "../physical-joint-chart/prepareJointChartNearest";

/** Bind the rotation operations of a declared sequential chart. */
export function prepareXpbdJointChart(
  joint: IAutoMoviePhysicalJoint,
): AutoMovieEngineXpbdJoint.IChart | undefined {
  if (joint.order === undefined) return undefined;
  return {
    nearest: prepareJointChartNearest(joint),
    compose: prepareJointChartCompose(joint.order),
    directions: prepareJointChartDirections(joint.order),
  };
}
