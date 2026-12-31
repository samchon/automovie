import type { IAutoMovieClipMap, IAutoMovieResolvedRig } from "@automovie/interface";

import type { ILedCoordinate } from "../rig-asking/ILedCoordinate";
import { clipLinkClosure } from "./clipLinkClosure";
import { findRigEnd } from "./findRigEnd";
import { fixRigSite } from "./fixRigSite";

/** The settled map determines the frames used to compare lengths and directions. */
export function comparedClipLinks(
  rig: IAutoMovieResolvedRig,
  map: IAutoMovieClipMap,
  leaders: readonly ILedCoordinate[],
): Int32Array | undefined {
  const targets: Set<number> = new Set();
  if (map.pairs.length || map.chains.length) {
    const named: Map<string, number> = new Map(rig.links.map(({ id }, index) => [id, index]));
    for (const { to } of map.pairs) targets.add(named.get(to)!);
    for (const { to } of map.chains) {
      targets.add(named.get(to[0])!);
      targets.add(named.get(to[1])!);
    }
  }
  if (map.ends.length || map.contacts.length) {
    const endOf: ReturnType<typeof findRigEnd> = findRigEnd(rig);
    function include(id: string): void {
      const { from, site } = rig.ends[endOf(id)]!;
      targets.add(from);
      targets.add(fixRigSite(rig, site).link);
    }
    for (const { end } of map.ends) include(end);
    for (const { chain } of map.contacts) include(chain);
  }
  return clipLinkClosure(rig, targets, leaders);
}
