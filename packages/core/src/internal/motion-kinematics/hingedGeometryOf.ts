import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMoviePreparedChainPlant,
} from "@automovie/interface";

import { AutoMovieCoreHingedArmSwivel } from "../../kinematics/inverse/AutoMovieCoreHingedArmSwivel";
import { AutoMovieCoreDefaultJointAxes } from "../../kinematics/joint/AutoMovieCoreDefaultJointAxes";

/**
 * A hinged chain's own geometry: bone-local offsets, the mid rest and the hinge.
 */
export function hingedGeometryOf(
  source: Omit<IAutoMovieFitChainToTargetProps, "target">,
  prepared: IAutoMoviePreparedChainPlant,
): AutoMovieCoreHingedArmSwivel.IChain {
  return {
    midOffset: prepared.lowerOffset,
    midRest: prepared.lowerRotation,
    endOffset: prepared.effectorOffset,
    hinge: (
      source.jointAxes?.[source.chain.lower] ?? AutoMovieCoreDefaultJointAxes
    ).flexion,
  };
}
