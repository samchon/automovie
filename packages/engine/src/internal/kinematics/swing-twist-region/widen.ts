import type { IAutoMovieAngleRange, IAutoMovieJointConstraint, IAutoMovieJointRotationFrame } from "@automovie/interface";

import { prepareToRigAngle } from "../../joint-rom/prepareToRigAngle";
import { positiveModulo } from "../../scalar-arithmetic/scalarArithmetic";
import { SWING_TWIST_RAYS } from "../swing-twist/SWING_TWIST_RAYS";

/**
 * Widen each ray's reach by the proximal twist interval.
 *
 * A proximal twist turns every reached direction about the rest direction by
 * its angle (on a hip flexed forward it swings the thigh sideways), shifting
 * each ray's reach along the azimuth.
 */
export function widen(
  table: Float64Array,
  constraint: IAutoMovieJointConstraint,
  joint: IAutoMovieJointRotationFrame,
): Float64Array {
  const twist: IAutoMovieAngleRange | null = constraint.twist;
  if (
    joint.axes.rotationOrder === "flexion-abduction-twist" ||
    joint.axes.twistPlacement === "distal" ||
    twist === null
  )
    return table;
  const rig: (clinical: number | null) => number | null =
    prepareToRigAngle(joint.frame?.twist);
  const ends: readonly number[] = [rig(twist.min)!, rig(twist.max)!];
  const low: number = Math.min(...ends);
  const high: number = Math.max(...ends);

  // A twist interval of a whole turn carries every reached direction all the
  // way around the rest axis, so every ray reaches the farthest of all; its
  // shifts would visit every ray anyway, one degree at a time over a width
  // that may be any finite size.
  if (high - low >= 360)
    return new Float64Array(SWING_TWIST_RAYS).fill(
      Math.max(...table),
    );
  const width: number = 360 / SWING_TWIST_RAYS;
  const turned: Float64Array = new Float64Array(
    SWING_TWIST_RAYS,
  );
  for (let ray: number = 0; ray < SWING_TWIST_RAYS; ++ray) {
    let most: number = table[ray]!;

    // Narrower than a turn, the interval holds at most RAYS + 1 shifts a
    // width apart; the count also ends a walk whose `shift += width` no
    // longer moves a shift of magnitude past 2^53 widths.
    for (
      let shift: number = low, count: number = 0;
      shift <= high + 1e-9 && count <= SWING_TWIST_RAYS;
      shift += width, ++count
    ) {
      const from: number = positiveModulo(
        Math.round(ray - shift / width),
        SWING_TWIST_RAYS,
      );
      most = Math.max(most, table[from]!);
    }
    turned[ray] = most;
  }
  return turned;
}
