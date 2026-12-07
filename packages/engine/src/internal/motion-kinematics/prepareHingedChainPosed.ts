import type { IAutoMovieHingedArmSwivel } from "@automovie/interface";

import type { IPrepared as IPrepareHingedChainSourcePrepared } from "../hinged-arm-fit/prepare-hinged-chain-source/IPrepared";
import type { ISource as IPrepareHingedChainSourceSource } from "../hinged-arm-fit/prepare-hinged-chain-source/ISource";
import type { IHingedChainPosed } from "./IHingedChainPosed";

/**
 * Prepare the swivel geometry of a chain toward each of its requests, from the
 * geometry its source placed under the root's frame.
 */
export function prepareHingedChainPosed(
  source: Pick<IPrepareHingedChainSourceSource, "geometry">,
): IHingedChainPosed {
  const geometry: IAutoMovieHingedArmSwivel.IPrepared = source.geometry;
  return (
    at: IPrepareHingedChainSourcePrepared,
  ): IAutoMovieHingedArmSwivel.IPreparedTarget =>
    geometry.target(at.chain.target, at.chain.range);
}
