import type { IAutoMovieResolvedRig } from "@automovie/interface";

import { weighLinks } from "../tree-sweep/weighLinks";
import type { IPasses } from "./IPasses";

/** Give the masses of the links of a rig, those that the request has found already where it keeps them. */
export function weighRig(
  passes: Pick<IPasses, "weighRig">,
  rig: IAutoMovieResolvedRig,
): ReturnType<typeof weighLinks> {
  return passes.weighRig?.(rig) ?? weighLinks(rig);
}
