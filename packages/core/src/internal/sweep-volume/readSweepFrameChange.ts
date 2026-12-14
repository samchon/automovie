/**
 * Read the change from frame `a` to `b` of the vector at offset `k`.
 *
 * The vector is the origin or an axis, measured against frame `m`'s normal.
 */
export function readSweepFrameChange(
  frames: Float64Array,
  a: number,
  b: number,
  m: number,
  k: number,
): number {
  return (
    frames[m + 9]! * (frames[b + k]! - frames[a + k]!) +
    frames[m + 10]! * (frames[b + k + 1]! - frames[a + k + 1]!) +
    frames[m + 11]! * (frames[b + k + 2]! - frames[a + k + 2]!)
  );
}
