import type { IAutoMovieResolvedRig } from "@automovie/interface";

/**
 * The link that carries a site, with the site in it. One on loose matter is taken where the
 * matter rests, because no angle gives how it swings.
 */
export function fixRigSite(
  rig: IAutoMovieResolvedRig,
  site: number,
): IAutoMovieResolvedRig.IFixed {
  const { id, link, carried } = rig.sites[site]!;
  const { on } = rig.rig.sites![site]!;
  if (on.type === "link") return { link, transform: on.frame };
  if (carried === undefined)
    throw new Error(`No link carries site ${id}, so no chain ends at it.`);
  return carried;
}
