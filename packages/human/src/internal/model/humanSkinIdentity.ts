import type { IAutoMovieCompilerQueryContext, IAutoMovieModelProducts } from "@automovie/interface";

import { PREPARED_SKIN_VERSION } from "../skin-rig/archive/PREPARED_SKIN_VERSION";
import { digestHumanSkinTables } from "../skin-rig/archive/digestHumanSkinTables";
import { registeredChartDigest } from "./registeredChartDigest";

/** Keep the compiler digest spelling used by the skin archive header. */
export function humanSkinIdentity(
  context: Pick<IAutoMovieCompilerQueryContext, "digest">,
  input: Omit<IAutoMovieModelProducts.ISkinPreparation, "identity">,
): string {
  return context.digest({
    // Revise this producer when the registered chart or palette laws change.
    producer: "human.registeredSkin/3",
    version: PREPARED_SKIN_VERSION,
    charts: registeredChartDigest(),
    data: digestHumanSkinTables("construction"),
    parameters: input.parameters,
    skeleton: input.skeleton,
    ...(input.bind ? { bind: input.bind } : {}),
    construction: input.construction,
    ...(input.jaw ? { jaw: input.jaw } : {}),
  });
}
