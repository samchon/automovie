import type { IWalkPoleFramePlant } from "./IWalkPoleFramePlant";

/*
 * Place the straight carrying arm and pole at a plant.
 *
 * The arm meets the pole at the grip's neutral angle when the pole can
 * reach the floor with at least the requested lean from upright. The grip
 * height is s + r sin(e) at arm elevation e, and the angle between arm
 * and pole increases with e over the allowed elevations.
 * Parameter shoulder: The carrying shoulder's height above the floor, metres.
 * Parameter reach: The carrying arm's shoulder-to-wrist length, metres.
 * Parameter length: The carrying grip's distance from the pole's end, metres.
 * Parameter neutral: The grip's neutral angle, degrees in [0, 180].
 * Parameter lean: The pole's least lean from upright, degrees.
 * Returns: The plant; undefined when the pole is too short to reach the floor
 * from the lowest grip.
 */
export function walkPoleFramePlant(
  shoulder: number,
  reach: number,
  length: number,
  neutral: number,
  lean: number,
): IWalkPoleFramePlant | undefined {
  const top: number =
    (length * Math.cos((lean * Math.PI) / 180) - shoulder) / reach;
  if (top < -1) return undefined;
  const angle: (e: number) => number = prepareAngle(shoulder, reach, length);
  const want: number = (neutral * Math.PI) / 180;
  const low: number = -Math.PI / 2;
  const high: number = Math.asin(Math.min(1, top));
  let elevation: number = low;
  if (angle(high) <= want) elevation = high;
  else if (angle(low) < want) {
    // At the root, length sin(want - e) = shoulder + reach sin(e).
    // Expand the sine into a single phased sine, radius sin(phase - e).
    const across: number = length * Math.sin(want);
    const along: number = length * Math.cos(want) + reach;
    const phase: number = Math.atan2(across, along);
    const radius: number = Math.hypot(across, along);
    // At an interior root both cos(want - e) and cos(e) are nonnegative.
    // Their length-weighted sum is radius cos(phase - e), strictly positive
    // there. With phase in [0, pi], this selects the principal arcsine.
    const share: number = Math.max(-1, Math.min(1, shoulder / radius));
    elevation = Math.max(low, Math.min(high, phase - Math.asin(share)));
  }
  const grip: number = shoulder + reach * Math.sin(elevation);
  return {
    arm: (elevation * 180) / Math.PI,
    high: grip,
    pole: (-Math.asin(Math.min(1, grip / length)) * 180) / Math.PI,
  };
}

/*
 * The angle between a straight carrying arm and the pole, radians, at the arm's
 * elevation, radians.
 */
function prepareAngle(
  shoulder: number,
  reach: number,
  length: number,
): (e: number) => number {
  return (e: number): number =>
    e + Math.asin(Math.min(1, (shoulder + reach * Math.sin(e)) / length));
}
