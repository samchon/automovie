import type { ILink } from "./ILink";

/** Share the remaining angular correction by the swing reach left in the chain. */
export function aimShares(links: readonly ILink[]): number[] {
  const shares: number[] = new Array(links.length);
  let remaining: number = 0;
  for (let i: number = links.length - 1; i >= 0; --i) {
    const reach: number = links[i]!.reach;
    remaining += reach;
    shares[i] = remaining === 0 ? 0 : reach / remaining;
  }
  return shares;
}
