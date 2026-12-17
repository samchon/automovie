/**
 * The signed turn from one heading to another, degrees in [-180, 180).
 */
export function humanTravelLeafWalkPlanTurned(
  from: number,
  to: number,
): number {
  return ((((to - from) % 360) + 540) % 360) - 180;
}
