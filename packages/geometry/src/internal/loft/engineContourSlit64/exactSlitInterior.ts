/** The isolated interior stationary point of a squared segment distance. */
export function exactSlitInterior(
  xx: bigint, yy: bigint, xy: bigint, xz: bigint, yz: bigint,
): readonly [bigint, bigint, bigint] | null {
  const den: bigint = xx * yy - xy * xy;
  if (den === 0n) return null;
  const u: bigint = xz * yy - yz * xy;
  if (u <= 0n || u >= den) return null;
  const v: bigint = xz * xy - yz * xx;
  return v <= 0n || v >= den ? null : [u, v, den];
}
