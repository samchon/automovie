import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { IPasses } from "../leg-solving/IPasses";
import { weighLinks } from "../tree-sweep/weighLinks";

/** List what is assumed of the masses of a rig, one finding for each link that states none. */
export function assumedMasses(
  rig: IAutoMovieResolvedRig,
): readonly IPasses.IFinding[] {
  if (rig.mass !== null) return [];
  return weighLinks(rig).findings;
}
