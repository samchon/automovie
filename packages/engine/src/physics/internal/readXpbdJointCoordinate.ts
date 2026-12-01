import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalJointAxis,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieEnginePhysicalJointChart } from "../AutoMovieEnginePhysicalJointChart";

/*
 * A free axis's coordinate, the one the joint's admission clamps
 * (`projectPhysicalJointRotation`): the chart's angle where the joint declares
 * a chart, else the twist coordinate `2 atan(q.axis / w)`; none for a
 * swing-twist gate, which has no coordinate per axis, so a gated joint's axes
 * stay free and the joints' pass restores its gate.
 * Parameter joint: The joint's profile.
 * Parameter declared: The free axis.
 * Returns: Its coordinate, radians, in the child's anchor frame relative to
 * the parent's, unit; none for a gated joint.
 */
export function prepareReadXpbdJointCoordinate(
  joint: IAutoMoviePhysicalJoint,
  declared: IAutoMoviePhysicalJointAxis,
): (relative: IAutoMovieQuaternion) => number | null {
  if (joint.range !== undefined) return () => null;
  const { axis } = declared;
  if (joint.order === undefined)
    return (relative) => {
      const sign: number = relative.w < 0 ? -1 : 1;
      return 2 * Math.atan2(relative[axis] * sign, Math.abs(relative.w));
    };
  const turn: number = joint.order.indexOf(axis);
  return (relative) =>
    AutoMovieEnginePhysicalJointChart.nearest(joint, relative)[turn]!;
}
