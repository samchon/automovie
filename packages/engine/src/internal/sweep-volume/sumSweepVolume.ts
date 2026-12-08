/** Sum the volume at a trial scale, section moments and pose fixed. */
export function sumSweepVolume(
  moments: Float64Array,
  scales: Float64Array,
  changes: Float64Array,
): number {
  let volume: number = 0;
  for (let i: number = 0; i < scales.length; ++i) {
    const s: number = scales[i]!;
    volume +=
      s * s * moments[3 * i]! * changes[3 * i]! +
      s *
        s *
        s *
        (moments[3 * i + 1]! * changes[3 * i + 1]! +
          moments[3 * i + 2]! * changes[3 * i + 2]!);
  }
  return volume;
}
