import type { IBodySite } from "./IBodySite";

/**
 * Pick the sites that become the next keys, the one that misses most first.
 *
 * A run of sites that ask for a change takes its open ends and its worst, so
 * the curve spans it. A run between two keys takes its middle. A key is picked
 * again when a freedom of a hold has altered under it.
 *
 * @param sites All sites, increasing in time.
 * @param asks Whether a site needs a solve of its own.
 */
export function pickBodySites(sites: readonly IBodySite[], asks: (site: IBodySite) => boolean): IBodySite[] {
  const picked = new Set<IBodySite>();
  const most = ({ readings }: IBodySite): number =>
    readings.reduce((sum, { shares }) => shares.reduce((a, b) => Math.max(a, b), sum), -Infinity);
  for (let from: number = 0; from < sites.length; ++from) {
    const site: IBodySite = sites[from]!;
    if (!asks(site)) continue;
    if (site.values) {
      picked.add(site);
      continue;
    }
    let to: number = from;
    while (to + 1 < sites.length && !sites[to + 1]!.values && asks(sites[to + 1]!)) ++to;
    const before: boolean = !!sites[from - 1]?.values, after: boolean = !!sites[to + 1]?.values;
    if (before && after) picked.add(sites[Math.floor((from + to) / 2)]!);
    if (!before) picked.add(site);
    if (!after) picked.add(sites[to]!);
    if (!before && !after) picked.add(sites.slice(from, to + 1).reduce((worst, item) => most(item) > most(worst) ? item : worst));
    from = to;
  }
  return [...picked].sort((a, b) => most(b) - most(a) || a.time - b.time);
}
