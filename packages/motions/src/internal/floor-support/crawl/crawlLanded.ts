/**
 * The limbs' mean placement share where the crawl lands, the stride's offset
 * its first prints take.
 *
 * Part of `crawl.plan`, which prepares it once per plan.
 * Parameter prepared: What the plan prepared for it.
 * Returns: The plan's `landed`.
 */
export function crawlLanded(
  centres: readonly ((j: number) => number)[],
): number {
  return (
    centres.reduce((sum: number, centred): number => sum + centred(0), 0) /
    centres.length
  );
}
