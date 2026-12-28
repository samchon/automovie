import type { IAutoMovieResolvedRig } from "@automovie/interface";

/** Index a rig once for all sets of a reading. Solid numbers follow declaration order. */
export function prepareSolidOwners(): (rig: IAutoMovieResolvedRig) => IOwners {
  const known = new Map<IAutoMovieResolvedRig, IOwners>();
  return (rig) => {
    let found = known.get(rig);
    if (!found) {
      const numbers = new Map(rig.links.map(({ id }, link) => [id, link]));
      const owners: number[] = [];
      const present = new Set<number>();
      for (const { id, solids } of rig.rig.links) {
        if (solids.length === 0) continue;
        const link = numbers.get(id) ?? -1;
        present.add(link);
        for (let i = 0; i < solids.length; ++i) owners.push(link);
      }
      const links = Array.from(rig.links.keys()).filter((link) => present.has(link));
      known.set(rig, (found = { links, owners }));
    }
    return found;
  };
}

interface IOwners {
  /** Links with solids, in resolved order. */
  readonly links: readonly number[];
  /** Resolved link per declared solid. */
  readonly owners: readonly number[];
}
