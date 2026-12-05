/** The quintic step from 0 at 0 to 1 at 1, C2 at both ends. */
export function humanNailStep(t: number): number {
  const x: number = Math.max(0, Math.min(1, t));
  return x * x * x * (10 + x * (-15 + 6 * x));
}
