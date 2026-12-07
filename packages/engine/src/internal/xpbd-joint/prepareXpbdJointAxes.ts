import type { IAutoMoviePhysicalJoint } from "@automovie/interface";

import type { AutoMovieEngineXpbdJoint } from "../../physics/AutoMovieEngineXpbdJoint";
import { prepareReachesXpbdJointBound } from "./prepareReachesXpbdJointBound";
import { prepareReadXpbdJointCoordinate } from "./prepareReadXpbdJointCoordinate";
import { readXpbdJointAxisUnit } from "./readXpbdJointAxisUnit";

/** Bind each free axis in declared order to its coordinate and bound. */
export function prepareXpbdJointAxes(
  joint: IAutoMoviePhysicalJoint,
): readonly AutoMovieEngineXpbdJoint.IAxis[] {
  return joint.axes.map((declared): AutoMovieEngineXpbdJoint.IAxis => {
    const turn: number | undefined = joint.order?.indexOf(declared.axis);
    return {
      declared,
      unit: readXpbdJointAxisUnit(declared.axis),
      turn,
      coordinate: prepareReadXpbdJointCoordinate(joint, declared, turn),
      reaches: prepareReachesXpbdJointBound(declared),
    };
  });
}
