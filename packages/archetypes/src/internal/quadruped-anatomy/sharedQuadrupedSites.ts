/** The first cohort's sites whose names every cohort can supply to the rig. */
export function sharedQuadrupedSites<T extends { readonly id: string }>(
  variants: readonly { readonly sites: readonly T[] }[],
): readonly T[] {
  const first = variants[0]!.sites;
  if (variants.length === 1 || first.length === 0) return first;
  if (first.length === 1) {
    const { id } = first[0]!;
    for (let i = 1; i < variants.length; ++i)
      if (!variants[i]!.sites.some((site) => site.id === id)) return [];
    return first;
  }
  // Each cohort can advance a name only once. A missing name can never catch up.
  const through = new Map<string, number>();
  for (const { id } of first) through.set(id, 0);
  let remaining = through.size;
  for (let i = 1; i < variants.length; ++i) {
    let matched = 0;
    for (const { id } of variants[i]!.sites)
      if (through.get(id) === i - 1) {
        through.set(id, i);
        if (++matched === remaining) break;
      }
    if (matched === 0) return [];
    remaining = matched;
  }
  return remaining === through.size
    ? first
    : first.filter(({ id }) => through.get(id) === variants.length - 1);
}
