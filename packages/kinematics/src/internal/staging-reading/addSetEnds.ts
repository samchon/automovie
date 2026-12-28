import type {
  IAutoMovieResolvedSet,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { IReadSource } from "./IReadSource";
import { addBodyEnds } from "./addBodyEnds";
import { solidLinks } from "./solidLinks";

/** Add the links whose solids belong to a group, and tell of which bodies the load counts too. */
export function addSetEnds(
  staging: IAutoMovieResolvedStaging,
  carried: Set<number>,
  source: IReadSource,
  set: IAutoMovieResolvedSet,
): void {
  for (const { body, links, solids } of set.parts) {
    const { rig } = staging.bodies[body]!;
    const kept: Set<number> = new Set<number>();
    if (links.length > 0) {
      const allowed: Set<number> = new Set<number>(links);
      for (const link of solidLinks(rig))
        if (allowed.has(link)) kept.add(link);
    }
    if (solids.length > 0) {
      const linkById: Map<string, number> = new Map<string, number>();
      for (let i: number = 0; i < rig.links.length; ++i)
        linkById.set(rig.links[i]!.id, i);
      const owners: number[] = [];
      for (let i: number = 0; i < rig.rig.links.length; ++i) {
        const { id, solids: own } = rig.rig.links[i]!;
        if (own.length === 0) continue;
        const link: number = linkById.get(id) ?? -1;
        for (let j: number = 0; j < own.length; ++j) owners.push(link);
      }
      for (let i: number = 0; i < solids.length; ++i)
        kept.add(owners[solids[i]!]!);
    }
    addBodyEnds(source, body, kept);
    if (set.carried) carried.add(body);
  }
}
