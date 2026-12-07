/** The minimum-jerk rate over its peak at a span share: `16 u²(1 - u)²`. */
export function minimumJerkRateScale(u: number): number {
  const w: number = u * (1 - u);
  return 16 * w * w;
}
