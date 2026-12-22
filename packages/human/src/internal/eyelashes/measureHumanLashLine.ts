/**
 * Measure a line of vertices without the steps it takes between them.
 *
 * Each vertex moves to the mean of the line over a window centred on it, and
 * the length runs along the moved points. The window shrinks toward either end,
 * so both ends stay.
 *
 * @param positions Skin positions, three per vertex, metres.
 * @param line Vertices in order.
 * @param reach Half the window along the line, metres. Zero measures the
 *   line itself.
 * @returns Length from the first vertex at each vertex, metres.
 */
export function measureHumanLashLine(
  positions: ArrayLike<number>,
  line: ArrayLike<number>,
  reach: number,
): Float64Array {
  const count: number = line.length;
  const raw: Float64Array = new Float64Array(count);
  function measure(out: Float64Array, place: (i: number, k: number) => number): Float64Array {
    for (let i: number = 1; i < count; ++i)
      out[i] = out[i - 1]! + Math.hypot(
        place(i, 0) - place(i - 1, 0), place(i, 1) - place(i - 1, 1), place(i, 2) - place(i - 1, 2),
      );
    return out;
  }
  const at: (i: number, k: number) => number = (i, k) => positions[3 * line[i]! + k]!;
  measure(raw, at);
  if (reach === 0) return raw;

  // The integral of the line up to a length, one row per vertex.
  const sums: Float64Array = new Float64Array(3 * count);
  for (let i: number = 1; i < count; ++i)
    for (let k: number = 0; k < 3; ++k)
      sums[3 * i + k] = sums[3 * i - 3 + k]! +
        (raw[i]! - raw[i - 1]!) * (at(i, k) + at(i - 1, k)) / 2;
  function integral(length: number, k: number): number {
    let i: number = 1;
    while (i < count - 1 && raw[i]! < length) ++i;
    const span: number = raw[i]! - raw[i - 1]!;
    const part: number = length - raw[i - 1]!;
    const share: number = span > 0 ? part / span : 0;
    const end: number = at(i - 1, k) + share * (at(i, k) - at(i - 1, k));
    return sums[3 * i - 3 + k]! + part * (at(i - 1, k) + end) / 2;
  }
  const smooth: Float64Array = new Float64Array(3 * count);
  for (let i: number = 0; i < count; ++i) {
    const half: number = Math.min(reach, raw[i]!, raw[count - 1]! - raw[i]!);
    for (let k: number = 0; k < 3; ++k)
      smooth[3 * i + k] = half > 0
        ? (integral(raw[i]! + half, k) - integral(raw[i]! - half, k)) / (2 * half)
        : at(i, k);
  }
  return measure(new Float64Array(count), (i, k) => smooth[3 * i + k]!);
}
