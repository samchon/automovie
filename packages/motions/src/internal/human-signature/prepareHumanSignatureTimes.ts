/**
 * Instants from `start` to `end` at a rate, each `start + k / rate` from its
 * index: two series from one `start` whose rates divide one another share
 * their common instants bit for bit (`k / 30` is `4k / 120`), where a running
 * sum's rounding would have a film resolved twice at one instant.
 */
export function prepareHumanSignatureTimes(
  start: number,
  end: number,
  rate: number = 60,
): number[] {
  const out: number[] = [];
  for (let k: number = 0; start + k / rate <= end + 1e-9; k++)
    out.push(start + k / rate);
  return out;
}
