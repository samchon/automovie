import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalJointAxis,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieEngineXpbdJoint } from "../../physics/AutoMovieEngineXpbdJoint";
import { READ_XPBD_JOINT_DIRECTIONS_AXES } from "./READ_XPBD_JOINT_DIRECTIONS_AXES";
import { completeReadXpbdJointDirections } from "./completeReadXpbdJointDirections";
import { readXpbdJointAxisUnit } from "./readXpbdJointAxisUnit";

/**
 * The directions of a joint's motion subspace at a relative rotation, in its
 * parent's anchor frame: each free axis's, in the joint's axis order, as the
 * articulated solve moves it (the chart's axes at the configuration,
 * `AutoMovieEnginePhysicalJointChart.directions`, or the frame's axes for a joint
 * without a chart), then the locked ones completing them to a basis: the normal
 * of two free directions, or, for one, the first locked direction made
 * perpendicular to it and their normal.
 * @param joint The joint's profile.
 * @returns Three directions at the child's anchor frame relative to the
 * parent's, unit: the free ones first, then the locked.
 */
export function prepareReadXpbdJointDirections(
  joint: IAutoMoviePhysicalJoint,
  chart: AutoMovieEngineXpbdJoint.IChart | undefined,
): (
  relative: IAutoMovieQuaternion,
  angles?: readonly number[],
) => IAutoMovieVector3[] {
  const order: readonly IAutoMoviePhysicalJointAxis["axis"][] | undefined =
    joint.order;
  const freeAxes: readonly IAutoMoviePhysicalJointAxis["axis"][] =
    joint.axes.map((declared) => declared.axis);
  const lockedAxes: readonly IAutoMoviePhysicalJointAxis["axis"][] =
    READ_XPBD_JOINT_DIRECTIONS_AXES.filter(
      (axis): boolean => !freeAxes.includes(axis),
    );
  if (order === undefined || chart === undefined) {
    const free: readonly IAutoMovieVector3[] = freeAxes.map(
      readXpbdJointAxisUnit,
    );
    const locked: readonly IAutoMovieVector3[] = lockedAxes.map(
      readXpbdJointAxisUnit,
    );
    const directions: IAutoMovieVector3[] = completeReadXpbdJointDirections(
      free,
      locked,
    );
    return () => directions;
  }
  const freeTurns: readonly number[] = freeAxes.map((axis) =>
    order.indexOf(axis),
  );
  const lockedTurns: readonly number[] = lockedAxes.map((axis) =>
    order.indexOf(axis),
  );
  return (relative, angles) => {
    const directions: IAutoMovieVector3[] = chart.directions(
      angles ?? chart.nearest(relative),
    );
    return completeReadXpbdJointDirections(
      freeTurns.map((turn) => directions[turn]!),
      lockedTurns.map((turn) => directions[turn]!),
    );
  };
}
