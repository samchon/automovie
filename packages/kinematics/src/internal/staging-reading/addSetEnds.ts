import type {
  IAutoMovieResolvedSet,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { IReadSource } from "./IReadSource";
import { addBodyEnds } from "./addBodyEnds";
import type { prepareSolidOwners } from "./prepareSolidOwners";

/** Add the links whose solids belong to a group, and tell of which bodies the load counts too. */
export function addSetEnds(
  staging: IAutoMovieResolvedStaging,
  carried: Set<number>,
  source: IReadSource,
  set: IAutoMovieResolvedSet,
  ownersOf: ReturnType<typeof prepareSolidOwners>,
): void {
  for (const { body, links, solids } of set.parts) {
    const { rig } = staging.bodies[body]!;
    const kept: Set<number> = new Set<number>();
    if (links.length > 0) {
      const allowed: Set<number> = new Set<number>(links);
      for (const link of ownersOf(rig).links)
        if (allowed.has(link)) kept.add(link);
    }
    if (solids.length > 0) {
      const { owners } = ownersOf(rig);
      for (let i: number = 0; i < solids.length; ++i)
        kept.add(owners[solids[i]!]!);
    }
    addBodyEnds(source, body, kept);
    if (set.carried) carried.add(body);
  }
}
