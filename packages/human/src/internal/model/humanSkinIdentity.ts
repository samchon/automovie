import type { IAutoMovieCompilerQueryContext, IAutoMovieModelProducts } from "@automovie/interface";

import { PREPARED_SKIN_VERSION } from "../skin-rig/archive/PREPARED_SKIN_VERSION";
import { digestHumanSkinTables } from "../skin-rig/archive/digestHumanSkinTables";

/** The archive protocol carries the raw SHA-256 hex digest. */
export function humanSkinIdentity(
  context: Pick<IAutoMovieCompilerQueryContext, "digest">,
  input: Omit<IAutoMovieModelProducts.ISkinPreparation, "identity">,
): string {
  return context.digest({
    version: PREPARED_SKIN_VERSION,
    data: digestHumanSkinTables("construction"),
    parameters: input.parameters,
    skeleton: input.skeleton,
    construction: input.construction,
    ...(input.jaw ? { jaw: input.jaw } : {}),
  }).slice("sha256:".length);
}
