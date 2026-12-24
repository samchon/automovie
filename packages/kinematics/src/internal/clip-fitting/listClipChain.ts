/**
 * The numbers from one link down to another one, both included.
 *
 * @param parent The number of a link's parent, -1 for a root.
 * @returns `null` when the first one does not carry the last one.
 */
export function listClipChain(
  parent: (link: number) => number,
  first: number,
  last: number,
): readonly number[] | null {
  const chain: number[] = [];
  for (let link: number = last; link >= 0; link = parent(link)) {
    chain.push(link);
    if (link === first) return chain.reverse();
  }
  return null;
}
