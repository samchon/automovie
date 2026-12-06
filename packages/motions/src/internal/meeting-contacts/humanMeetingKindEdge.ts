/**
 * The floor distance from a pivot at which a contact `dy` above it lies at the
 * pivot's full reach; none for a band beyond the reach.
 */
export function humanMeetingKindEdge(radius: number, dy: number): number {
  return Math.sqrt(Math.max(0, radius * radius - dy * dy));
}
