import type { IAutoMovieConstructionSplitHostCut } from "@automovie/interface";

import type { IHumanCrotchSplitParams } from "./IHumanCrotchSplitParams";

/**
 * Convert injectable crotch split parameters into the engine split node's
 * host-cut specification in metres and radians (`Derived` unit conversion).
 *
 * @param params Injectable crotch split parameters.
 * @returns Engine host-cut declaration.
 */
export function buildHumanCrotchHostCut(
  params: Pick<IHumanCrotchSplitParams, "hostCutRiseMm" | "hostCutOriginPhaseRad">,
): IAutoMovieConstructionSplitHostCut {
  if (params.hostCutRiseMm < 0)
    throw new Error("crotch host-cut peak rise must be non-negative");
  return {
    riseMetres: params.hostCutRiseMm / 1000,
    originPhase: params.hostCutOriginPhaseRad,
  };
}
