/** Differentiate the endpoint correction t²(1−t)³/2 in span coordinates. */
export function endpointSlope(t: number): number {
  const r: number = 1 - t;
  return t * r * r * (1 - 2.5 * t);
}
