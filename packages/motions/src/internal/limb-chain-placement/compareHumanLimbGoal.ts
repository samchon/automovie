import type { IAutoMovieHumanLimbGoal } from "@automovie/interface";

import { compareAbsentFirst } from "../total-order/compareAbsentFirst";
import { compareTotalQuaternion } from "../total-order/compareTotalQuaternion";
import { compareTotalVector3 } from "../total-order/compareTotalVector3";

/**
 * Two limb goals in the total order of their geometry.
 *
 * The goals are compared by the point, the bend, the contact and the
 * rotation, in that order, each in the IEEE 754 total order of its components
 * (IEEE 754-2019 §5.10, `totalOrder`). An absent contact or rotation comes
 * first. Goals that differ only in other members tie.
 * Parameter a: The first goal.
 * Parameter b: The second goal.
 * Returns: -1 where `a` is first, 1 where `b` is, 0 where their geometry is the
 *   same to the bit.
 */
export function compareHumanLimbGoal(
  a: IAutoMovieHumanLimbGoal,
  b: IAutoMovieHumanLimbGoal,
): number {
  return (
    compareTotalVector3(a.point, b.point) ||
    compareTotalVector3(a.bend, b.bend) ||
    compareAbsentFirst(a.contact, b.contact, compareTotalVector3) ||
    compareAbsentFirst(a.rotation, b.rotation, compareTotalQuaternion)
  );
}
