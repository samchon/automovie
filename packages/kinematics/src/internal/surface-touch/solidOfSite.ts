import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigSolid,
} from "@automovie/interface";

/**
 * Find the solid named by a site without allocating a flattened list of every solid on the rig.
 * Checks the site's own link first (required for admitted rigs), falling back to a direct link scan.
 */
export function solidOfSite(
  rig: IAutoMovieResolvedRig,
  site: number,
  solidId: string,
): IAutoMovieRigSolid | null {
  const own: number | undefined = rig.sites[site]?.link;
  if (own !== undefined && own >= 0) {
    const solids: readonly IAutoMovieRigSolid[] | undefined =
      rig.rig.links[own]?.solids;
    if (solids !== undefined) {
      for (const solid of solids) {
        if (solid.id === solidId) return solid;
      }
    }
  }
  for (const link of rig.rig.links) {
    for (const solid of link.solids) {
      if (solid.id === solidId) return solid;
    }
  }
  return null;
}
