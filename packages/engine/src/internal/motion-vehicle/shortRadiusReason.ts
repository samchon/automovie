/** Explain why the trajectory has no turn centre on the rear axle. */
export function shortRadiusReason(rear: number, bend: number): string {
  return `the trajectory radius ${1 / bend} m is shorter than the ${rear} m from the trajectory point to the rear axle`;
}
