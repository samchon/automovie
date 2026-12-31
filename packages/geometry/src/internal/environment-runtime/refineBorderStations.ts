/**
 * Halve the stretches between the stations of a border until each one follows its ground.
 *
 * A stretch no longer than `least` stays whole, so a step of the ground ends the division too.
 *
 * @param stations Shares of the border in ascending order, at least one.
 * @param follows Whether the places read on a stretch tell its ground closely enough.
 * @param least Shortest share that is divided, above 0.
 */
export function refineBorderStations(
  stations: readonly number[],
  follows: (from: number, to: number) => boolean,
  least: number,
): number[] {
  let from: number = stations[0]!;
  const refined: number[] = [from];
  for (const station of stations.slice(1)) {
    const pending: number[] = [station];
    while (pending.length) {
      const to: number = pending[pending.length - 1]!;
      if (to - from > least && !follows(from, to)) {
        pending.push(from + (to - from) / 2);
        continue;
      }
      pending.pop();
      refined.push(to);
      from = to;
    }
  }
  return refined;
}
