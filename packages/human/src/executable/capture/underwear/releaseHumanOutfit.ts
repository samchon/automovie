/**
 * Release independent resources in the order the outfit owns them.
 *
 * Preserve a single exception unchanged and keep simultaneous failures in
 * release order. One layer cannot prevent a later one from being detached.
 */
export function releaseHumanOutfit(steps: readonly (() => void)[]): void {
  const failures: unknown[] = [];
  for (const release of steps) {
    try {
      release();
    } catch (error) {
      failures.push(error);
    }
  }
  if (failures.length === 1) throw failures[0];
  if (failures.length > 1)
    throw new AggregateError(failures, "Outfit disposal failed.");
}
