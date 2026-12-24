/**
 * Share `total` bars among runs so that the longest bar is as short as it can be. Each run
 * keeps one bar at least, so there are more than `total` where there are more runs.
 */
export function shareBars(lengths: readonly number[], total: number): number[] {
  const counts: number[] = lengths.map(() => 1);
  for (let left: number = total - lengths.length; left > 0; --left) {
    let most: number = 0;
    for (let i: number = 1; i < lengths.length; ++i)
      if (lengths[i]! / counts[i]! > lengths[most]! / counts[most]!) most = i;
    ++counts[most]!;
  }
  return counts;
}
