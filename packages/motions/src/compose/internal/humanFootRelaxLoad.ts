/*
 * Whether a planted foot bears at an action second, as the share the limit
 * reads (`walkLeg.dorsal`): it bears strictly between its landing and its
 * lift, the contact window's own state, with no ramp of its own between the
 * two limits, which no study relates to a partial load.
 * Parameter end: The second the foot lifts.
 * Parameter start: The second the plant began.
 * Returns: The load at an action second: 1 between the landing and the lift, 0
 * at and outside them.
 */
export function prepareHumanFootRelaxLoad(
  end: number,
  start: number = -Infinity,
): (t: number) => number {
  return (t: number): number => (start < t && t < end ? 1 : 0);
}
