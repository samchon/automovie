/** Measure the metric distance from a chart offset to a segment, in mm. */
export function solidMeshLoopSegment(
  px: number,
  py: number,
  dx: number,
  dy: number,
  E: number,
  F: number,
  G: number,
): number {
  const dd: number = E * dx * dx + 2 * F * dx * dy + G * dy * dy;
  const pd: number = E * px * dx + F * (px * dy + py * dx) + G * py * dy;
  const t: number = dd > 0 ? Math.min(1, Math.max(0, pd / dd)) : 0;
  const x: number = px - t * dx;
  const y: number = py - t * dy;
  return Math.sqrt(Math.max(0, E * x * x + 2 * F * x * y + G * y * y));
}
