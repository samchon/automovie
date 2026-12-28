import type { IAutoMovieResolvedFrame } from "@automovie/interface";

import type { StatementAsk } from "../statement-measuring/StatementAsk";
import type { IPoseProblem } from "./IPoseProblem";

/**
 * Choose the chains whose rule for the free turn counts.
 *
 * A rule counts where something holds the place of the chain's site, where the whole chain
 * is unknown, and where nobody states a value that moves the named joint. A stated one says
 * already where that joint stands.
 *
 * @param begin Number of the first of them in the ground. The others follow downwards.
 */
export function chooseBends(
  bodies: readonly IPoseProblem.IBody[],
  freedoms: readonly IPoseProblem.IFreedom[],
  asks: Iterable<readonly StatementAsk[]>,
  begin: number,
): readonly IPoseProblem.IBend[] {
  const heldSites: Map<number, Set<number>> = new Map();
  const heldLinks: Map<number, Set<number>> = new Map();
  const record = (frame: IAutoMovieResolvedFrame): void => {
    if (frame.type !== "fixed") return;
    if (frame.site >= 0) {
      let sites = heldSites.get(frame.body);
      if (sites === undefined) heldSites.set(frame.body, sites = new Set());
      sites.add(frame.site);
    }
    let links = heldLinks.get(frame.body);
    if (links === undefined) heldLinks.set(frame.body, links = new Set());
    links.add(frame.link);
  };
  for (const list of asks)
    for (const ask of list) {
      if (ask.type === "place") {
        if (ask.shift) {
          record(ask.frame);
          record(ask.in);
        }
      } else if (
        ask.type === "hold" &&
        (ask.directions[0] !== null || ask.directions[1] !== null || ask.directions[2] !== null)
      ) {
        record(ask.a);
        record(ask.b);
      }
    }
  const found: IPoseProblem.IBend[] = [];
  for (const [place, { body, rig, columns }] of bodies.entries()) {
    const sites = heldSites.get(body);
    const links = heldLinks.get(body);
    if (sites === undefined && links === undefined) continue;
    for (const [end, { site, links: chainLinks, coordinates, bend }] of rig.ends.entries()) {
      const siteLink: number = rig.sites[site]!.link;
      if (bend < 0 || siteLink < 0) continue;
      if (!(sites?.has(site) || links?.has(siteLink))) continue;
      if (coordinates.some((coordinate: number): boolean => columns[coordinate]! < 0))
        continue;
      // The joint is carried by the links before its own, and its own values turn only what lies behind it.
      let hasCarrier: boolean = false;
      let stated: boolean = false;
      for (const link of chainLinks) {
        if (link >= bend) continue;
        hasCarrier = true;
        const { first, count } = rig.links[link]!;
        for (let index: number = 0; index < count; ++index)
          if (!freedoms[columns[first + index]!]!.habit) {
            stated = true;
            break;
          }
        if (stated) break;
      }
      if (hasCarrier && !stated)
        found.push({ number: begin - 2 * found.length, body: place, end });
    }
  }
  return found;
}
