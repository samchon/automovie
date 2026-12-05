import type { IAutoMovieFitChainToTargetProps, IAutoMoviePreparedChainPlant, IAutoMovieHingedArmSwivel } from "@automovie/interface";
import { AutoMovieEngineHingedArmSwivel } from "../../kinematics/AutoMovieEngineHingedArmSwivel";
import type { IPrepared as IPrepareHingedChainSourcePrepared } from "../hinged-arm-fit/prepare-hinged-chain-source/IPrepared";

import type { IHingedChainPosed } from "./IHingedChainPosed";
import { hingedGeometryOf } from "./hingedGeometryOf";

/**
 * Prepare the swivel geometry of a chain toward each of its requests.
 */
export function prepareHingedChainPosed(
  source: Omit<IAutoMovieFitChainToTargetProps, "target">,
  prepared: IAutoMoviePreparedChainPlant,
): IHingedChainPosed {
  const geometry: IAutoMovieHingedArmSwivel.IPrepared =
    AutoMovieEngineHingedArmSwivel.prepare(hingedGeometryOf(source, prepared))(
      prepared.upper,
    );
  return (
    at: IPrepareHingedChainSourcePrepared,
  ): IAutoMovieHingedArmSwivel.IPreparedTarget =>
    geometry.target(at.chain.target, at.chain.range);
}
