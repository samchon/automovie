import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalJointAxis,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEnginePhysicalJointChart } from "../AutoMovieEnginePhysicalJointChart";

/*
 * The directions of a joint's motion subspace at a relative rotation, in its
 * parent's anchor frame: each free axis's, in the joint's axis order, as the
 * articulated solve moves it (the chart's axes at the configuration,
 * `AutoMovieEnginePhysicalJointChart.directions`, or the frame's axes for a joint
 * without a chart), then the locked ones completing them to a basis: the normal
 * of two free directions, or, for one, the first locked direction made
 * perpendicular to it and their normal.
 * Parameter joint: The joint's profile.
 * Returns: Three directions at the child's anchor frame relative to the
 * parent's, unit: the free ones first, then the locked.
 */
export function prepareReadXpbdJointDirections(
  joint: IAutoMoviePhysicalJoint,
): (relative: IAutoMovieQuaternion) => IAutoMovieVector3[] {
  const order: readonly IAutoMoviePhysicalJointAxis["axis"][] | undefined =
    joint.order;
  const freeAxes: readonly IAutoMoviePhysicalJointAxis["axis"][] =
    joint.axes.map((declared) => declared.axis);
  const lockedAxes: readonly IAutoMoviePhysicalJointAxis["axis"][] =
    AXES.filter((axis): boolean => !freeAxes.includes(axis));
  if (order === undefined) {
    const free: readonly IAutoMovieVector3[] = freeAxes.map(unit);
    const locked: readonly IAutoMovieVector3[] = lockedAxes.map(unit);
    return () => complete(free, locked);
  }
  const freeTurns: readonly number[] = freeAxes.map((axis) =>
    order.indexOf(axis),
  );
  const lockedTurns: readonly number[] = lockedAxes.map((axis) =>
    order.indexOf(axis),
  );
  return (relative) => {
    const chart: IAutoMovieVector3[] =
      AutoMovieEnginePhysicalJointChart.directions(
        order,
        AutoMovieEnginePhysicalJointChart.nearest(joint, relative),
      );
    return complete(
      freeTurns.map((turn) => chart[turn]!),
      lockedTurns.map((turn) => chart[turn]!),
    );
  };
}

/*
 * The free directions and the locked ones that complete them to a basis.
 */
function complete(
  free: readonly IAutoMovieVector3[],
  locked: readonly IAutoMovieVector3[],
): IAutoMovieVector3[] {
  if (free.length === 2)
    return [
      ...free,
      AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.cross(free[0]!, free[1]!),
      ),
    ];
  if (free.length === 1) {
    const f: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(free[0]!);
    const l: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.addScaled(
        locked[0]!,
        f,
        -AutoMovieEngineVector3.dot(locked[0]!, f),
      ),
    );
    return [free[0]!, l, AutoMovieEngineVector3.cross(f, l)];
  }
  return [...free, ...locked];
}

/*
 * The joint frame's axes, in name order.
 */
const AXES: readonly IAutoMoviePhysicalJointAxis["axis"][] = ["x", "y", "z"];

/*
 * A joint-frame axis's unit vector.
 */
function unit(axis: IAutoMoviePhysicalJointAxis["axis"]): IAutoMovieVector3 {
  return {
    x: axis === "x" ? 1 : 0,
    y: axis === "y" ? 1 : 0,
    z: axis === "z" ? 1 : 0,
  };
}
