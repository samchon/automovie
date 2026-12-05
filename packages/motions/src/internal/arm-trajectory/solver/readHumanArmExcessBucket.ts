/**
 * The excess bucket of one arm's pairs whose moving side one of its segments
 * carries: a probe of the segment, or one of its shapes a corner or a solid
 * is read against (`IHumanArmExcess`).
 * Parameter a: The arm, 0 or 1.
 * Parameter owner: The segment.
 * Returns: The bucket.
 */
export function readHumanArmExcessBucket(
  a: number,
  owner: "upper" | "lower" | "hand",
): number {
  return 3 * a + (owner === "upper" ? 0 : owner === "lower" ? 1 : 2);
}
