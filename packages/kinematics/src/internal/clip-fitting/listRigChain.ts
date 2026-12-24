import type { IAutoMovieResolvedRig } from "@automovie/interface";

import { fixRigSite } from "./fixRigSite";
import { listClipChain } from "./listClipChain";

/** The links of an end behind `from`, outward up to the one that carries its site. */
export function listRigChain(
  rig: IAutoMovieResolvedRig,
  end: number,
): readonly number[] {
  const { from, site } = rig.ends[end]!;
  return listClipChain((link) => rig.links[link]!.parent, from, fixRigSite(rig, site).link)?.slice(1) ??
    [];
}
