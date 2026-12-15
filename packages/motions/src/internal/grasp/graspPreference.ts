/** The authored angle penalty in millimetres for a grasp floor. */
export function graspPreference(turn: number, tilt: number): number {
  return 0.01 * (Math.abs(turn) + Math.abs(tilt));
}
