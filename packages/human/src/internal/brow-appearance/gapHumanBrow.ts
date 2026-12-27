/**
 * Begin a brow at a distance from the midline.
 *
 * The line is cut there, or runs on level toward the nose.
 *
 * @param stations Distance from the midline and height of each station, the nose end first.
 * @param start Distance of the new end from the midline, in their unit.
 * @returns The new stations, the given ones where none lies beyond the new end.
 */
export function gapHumanBrow(
  stations: readonly (readonly [number, number])[],
  start: number,
): readonly (readonly [number, number])[] {
  const next: number = stations.findIndex(
    ([lateral]: readonly [number, number]): boolean => lateral > start,
  );
  if (next === -1) return stations;
  const [to, high]: readonly [number, number] = stations[next]!;
  const [from, low]: readonly [number, number] = stations[next -
    1] ??
    [start, high];
  const height: number = next === 0
    ? high
    : low + (high - low) * (start - from) / (to - from);
  return [[start, height], ...stations.slice(next)];
}
