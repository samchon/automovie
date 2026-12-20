import type { IAutoMovieCompilerQueryContext, IAutoMovieModelProducts } from "@automovie/interface";

import { PREPARED_SKIN_VERSION } from "../skin-rig/archive/PREPARED_SKIN_VERSION";
import { digestHumanSkinTables } from "../skin-rig/archive/digestHumanSkinTables";

/** Keep the compiler digest spelling used by the skin archive header. */
export function humanSkinIdentity(
  context: Pick<IAutoMovieCompilerQueryContext, "digest">,
  input: Omit<IAutoMovieModelProducts.ISkinPreparation, "identity">,
): string {
  return context.digest({
    version: PREPARED_SKIN_VERSION,
    data: digestHumanSkinTables("construction"),
    parameters: input.parameters,
    skeleton: input.skeleton,
    ...(input.bind ? { bind: input.bind } : {}),
    construction: input.construction,
    ...(input.jaw ? { jaw: input.jaw } : {}),
  });
}
