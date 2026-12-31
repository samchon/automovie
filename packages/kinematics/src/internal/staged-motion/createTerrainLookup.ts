import type { IAutoMovieStagedBody } from "@automovie/interface";

/**
 * Lazy cached lookup telling whether a body's link (or any link of the body when `link < 0`)
 * carries a terrain solid.
 */
export function createTerrainLookup(
  bodies: readonly IAutoMovieStagedBody[],
): (body: number, link: number) => boolean {
  const terrainByBody: Map<number, Uint8Array> = new Map();
  return (body: number, link: number): boolean => {
    let flags: Uint8Array | undefined = terrainByBody.get(body);
    if (flags === undefined) {
      const staged: IAutoMovieStagedBody | undefined = bodies[body];
      if (!staged) return false;
      const count: number = staged.rig.links.length;
      // Extra trailing slot stores whether any link of this body carries terrain (for link === -1).
      flags = new Uint8Array(count + 1);
      const rawById: Map<string, boolean> = new Map();
      for (const rawLink of staged.rig.rig.links) {
        if (rawLink.solids.some(({ kind }) => kind === "terrain"))
          rawById.set(rawLink.id, true);
      }
      if (rawById.size > 0) {
        let anyTerrain: number = 0;
        for (let i: number = 0; i < count; ++i) {
          if (rawById.get(staged.rig.links[i]!.id)) {
            flags[i] = 1;
            anyTerrain = 1;
          }
        }
        flags[count] = anyTerrain;
      }
      terrainByBody.set(body, flags);
    }
    if (link < 0) return flags[flags.length - 1] === 1;
    return flags[link] === 1;
  };
}
