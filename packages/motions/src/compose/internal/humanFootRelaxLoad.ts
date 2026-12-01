/*
 * Whether a planted foot bears at an action second, as the share the limit
 * reads (`walkLeg.dorsal`): it bears strictly between its landing and its
 * lift, the contact window's own state, with no ramp of its own between the
 * two limits, which no study relates to a partial load.
 * Parameter seconds: The action second.
 * Parameter leave: The second the foot lifts.
 * Parameter at: The second the plant began.
 * Returns: 1 between the landing and the lift, 0 at and outside them.
 */
export function humanFootRelaxLoad(
  seconds: number,
  leave: number,
  at: number = -Infinity,
): number {
  return at < seconds && seconds < leave ? 1 : 0;
}
