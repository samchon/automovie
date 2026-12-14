/** Convert a clinical joint angle to its signed rig frame. */
export function clinicalToRig(
  clinical: number,
  neutral: number,
  sign: number,
): number {
  return (clinical - neutral) / sign;
}
