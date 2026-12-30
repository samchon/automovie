import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { ILedCoordinate } from "../rig-asking/ILedCoordinate";

/** Close mapped links over their parents, range inputs and remote leaders. */
export function clipLinkClosure(
  rig: IAutoMovieResolvedRig,
  targets: Iterable<number>,
  leaders: readonly ILedCoordinate[],
): Int32Array | undefined {
  const links: Set<number> = new Set([0, ...targets]);
  const sources: Map<number, readonly number[]> = new Map(
    leaders.map(({ follower, leaders }) => [follower, leaders]),
  );
  const coordinates: Set<number> = new Set();
  function add(link: number): void {
    while (link > 0) {
      const { first, count, parent } = rig.links[link]!;
      for (let i: number = 0; i < count; ++i) coordinates.add(first + i);
      if (links.has(parent)) break;
      links.add(parent);
      link = parent;
    }
  }
  for (const link of links) if (link > 0) add(link);
  // A leader can be a channel, whose own sources still have to be read.
  for (const coordinate of coordinates) {
    const { link, by } = rig.coordinates[coordinate]!;
    if (link > 0 && !links.has(link)) {
      links.add(link);
      add(link);
    }
    if (by !== null) coordinates.add(by.coordinate);
    for (const leader of sources.get(coordinate) ?? []) coordinates.add(leader);
  }
  return links.size === rig.links.length ? undefined : Int32Array.from(links).sort();
}
