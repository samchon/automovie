/** Convert a rig angle to the clinical axis and neutral. */
export function rigToClinical(
  rig: number,
  sign: number,
  neutral: number,
): number {
  return sign * rig + neutral;
}
