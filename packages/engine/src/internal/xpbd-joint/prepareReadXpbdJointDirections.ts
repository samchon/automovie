import type {
  IAutoMoviePhysicalJoint,
  IAutoMoviePhysicalJointAxis,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieEngineXpbdJoint } from "../../physics/AutoMovieEngineXpbdJoint";
import { readXpbdJointAxisUnit } from "./readXpbdJointAxisUnit";
import { addScaled as addScaledVector3 } from "../vectors/vector3/addScaled";
import { cross as crossVector3 } from "../vectors/vector3/cross";
import { dot as dotVector3 } from "../vectors/vector3/dot";
import { normalize as normalizeVector3 } from "../vectors/vector3/normalize";

/**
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
    AXES.filter((axis): boolean => !freeAxes.includes(axis));
  if (order === undefined || chart === undefined) {
    const free: readonly IAutoMovieVector3[] = freeAxes.map(readXpbdJointAxisUnit);
    const locked: readonly IAutoMovieVector3[] = lockedAxes.map(readXpbdJointAxisUnit);
    const directions: IAutoMovieVector3[] = complete(free, locked);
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
    return complete(
      freeTurns.map((turn) => directions[turn]!),
      lockedTurns.map((turn) => directions[turn]!),
    );
  };
}

/**
 * The free directions and the locked ones that complete them to a basis.
 */
function complete(
  free: readonly IAutoMovieVector3[],
  locked: readonly IAutoMovieVector3[],
): IAutoMovieVector3[] {
  if (free.length === 2)
    return [
      ...free,
      normalizeVector3(
        crossVector3(free[0]!, free[1]!),
      ),
    ];
  if (free.length === 1) {
    const f: IAutoMovieVector3 = normalizeVector3(free[0]!);
    const l: IAutoMovieVector3 = normalizeVector3(
      addScaledVector3(
        locked[0]!,
        f,
        -dotVector3(locked[0]!, f),
      ),
    );
    return [free[0]!, l, crossVector3(f, l)];
  }
  return [...free, ...locked];
}

/**
 * The joint frame's axes, in name order.
 */
const AXES: readonly IAutoMoviePhysicalJointAxis["axis"][] = ["x", "y", "z"];
