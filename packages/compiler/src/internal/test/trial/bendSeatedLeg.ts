/**
 * The angles of a leg whose foot stands flat before a seat, by the law of cosines.
 *
 * @param stature Metres.
 * @param drop Metres from the hip down to the ankle.
 * @param ahead Metres from the hip forward to the ankle.
 * @returns Degrees: the thigh raised forward, the knee bent, the foot lifted.
 */
export function bendSeatedLeg(stature: number, drop: number, ahead: number): {
  readonly hip: number;
  readonly knee: number;
  readonly ankle: number;
} {
  const thigh: number = 0.245 * stature;
  const shank: number = 0.246 * stature;
  const fold: number = Math.acos((drop ** 2 + ahead ** 2 - thigh ** 2 - shank ** 2) / (2 * thigh * shank));
  const raise: number = Math.atan2(ahead, drop) + Math.atan2(shank * Math.sin(fold), thigh + shank * Math.cos(fold));
  const degrees = (angle: number): number => (angle * 180) / Math.PI;
  return { hip: degrees(raise), knee: degrees(fold), ankle: degrees(fold - raise) };
}
