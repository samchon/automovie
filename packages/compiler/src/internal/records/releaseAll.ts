/** Settle every reservation once, retaining the first cleanup failure. */
export function releaseAll(...groups: (() => void)[][]): void {
  let failure: { error: unknown } | undefined;
  for (const group of groups) {
    for (const release of group) {
      try { release(); } catch (error) { failure ??= { error }; }
    }
    group.length = 0;
  }
  if (failure) throw failure.error;
}
