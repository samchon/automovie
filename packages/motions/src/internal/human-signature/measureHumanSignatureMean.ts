/** The mean of a reading over instants. */
export function measureHumanSignatureMean(
  ts: readonly number[],
  read: (t: number) => number,
): number {
  return (
    ts.reduce((s: number, t: number): number => s + read(t), 0) / ts.length
  );
}
