/** Sort seconds, with those that lie nearer to each other than `near` as one. */
export function sortSeconds(
  seconds: readonly number[],
  near: number,
): readonly number[] {
  const sorted: readonly number[] = [...seconds].sort((a, b) => a - b);
  const kept: number[] = [];
  for (const second of sorted)
    if (!kept.length || second - kept[kept.length - 1]! > near)
      kept.push(second);
  return kept;
}
