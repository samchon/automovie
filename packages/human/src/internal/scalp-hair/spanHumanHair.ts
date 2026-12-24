/**
 * Half breadth of the scalp that a bob is hung to, `x_span` of the source.
 *
 * @reference charbaby src/charbaby/hair/qc_artist_grooms.py at 047e164d (MIT),
 *   `build_qc_artist_layered_bob`.
 *
 * @param starts Follicles from the centre of the head: forward, up, right.
 */
export function spanHumanHair(starts: Float64Array): number {
  const count: number = starts.length / 3;
  const aside: Float64Array = new Float64Array(count);
  for (let i: number = 0; i < count; ++i)
    aside[i] = Math.abs(starts[3 * i + 2]!);
  return aside.sort()[Math.floor(0.96 * (count - 1))]!;
}
