import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMoviePreparedChainPlant,
} from "@automovie/interface";

import { AutoMovieEngineDefaultJointAxes } from "../../kinematics/AutoMovieEngineDefaultJointAxes";
import { AutoMovieEngineHingedArmSwivel } from "../../kinematics/AutoMovieEngineHingedArmSwivel";

/**
 * A hinged chain's own geometry: bone-local offsets, the mid rest and the hinge.
 */
export function hingedGeometryOf(
  source: Omit<IAutoMovieFitChainToTargetProps, "target">,
  prepared: IAutoMoviePreparedChainPlant,
): AutoMovieEngineHingedArmSwivel.IChain {
  return {
    midOffset: prepared.lowerOffset,
    midRest: prepared.lowerRotation,
    endOffset: prepared.effectorOffset,
    hinge: (
      source.jointAxes?.[source.chain.lower] ?? AutoMovieEngineDefaultJointAxes
    ).flexion,
  };
}
