import type { IAutoMoviePhysicalJoint } from "@automovie/interface";

import { AutoMovieEnginePhysicalJointChart } from "../../physics/AutoMovieEnginePhysicalJointChart";
import type { AutoMovieEngineXpbdJoint } from "../../physics/AutoMovieEngineXpbdJoint";

/** Bind the rotation operations of a declared sequential chart. */
export function prepareXpbdJointChart(
  joint: IAutoMoviePhysicalJoint,
): AutoMovieEngineXpbdJoint.IChart | undefined {
  if (joint.order === undefined) return undefined;
  return {
    nearest: AutoMovieEnginePhysicalJointChart.prepareNearest(joint),
    compose: AutoMovieEnginePhysicalJointChart.prepareCompose(joint.order),
    directions: AutoMovieEnginePhysicalJointChart.prepareDirections(joint.order),
  };
}
