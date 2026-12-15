import type { IAutoMoviePhysicalJoint } from "@automovie/interface";

import type { AutoMovieCoreXpbdJoint } from "../../physics/solver/AutoMovieCoreXpbdJoint";
import { prepareReachesXpbdJointBound } from "./prepareReachesXpbdJointBound";
import { prepareReadXpbdJointCoordinate } from "./prepareReadXpbdJointCoordinate";
import { readXpbdJointAxisUnit } from "./readXpbdJointAxisUnit";

/** Bind each free axis in declared order to its coordinate and bound. */
export function prepareXpbdJointAxes(
  joint: IAutoMoviePhysicalJoint,
): readonly AutoMovieCoreXpbdJoint.IAxis[] {
  return joint.axes.map((declared): AutoMovieCoreXpbdJoint.IAxis => {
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
