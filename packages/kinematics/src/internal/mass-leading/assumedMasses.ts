import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { IPasses } from "../leg-solving/IPasses";
import { weighLinks } from "../tree-sweep/weighLinks";

/**
 * List what is assumed of the masses of a rig, one finding for each link that states none.
 *
 * @param passes Gives what the request has weighed already.
 */
export function assumedMasses(
  rig: IAutoMovieResolvedRig,
  passes?: Pick<IPasses, "weighRig">,
): readonly IPasses.IFinding[] {
  if (rig.mass !== null) return [];
  return (passes?.weighRig?.(rig) ?? weighLinks(rig)).findings;
}
