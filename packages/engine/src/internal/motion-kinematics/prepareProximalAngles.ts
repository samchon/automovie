import type { IAutoMovieFitChainToTargetProps, IAutoMovieQuaternion, IAutoMovieResolvedJointAngles } from "@automovie/interface";
import { AutoMovieEngineHingedArmSwivel } from "../../kinematics/AutoMovieEngineHingedArmSwivel";
import { AutoMovieEngineKinematicsJointRotation } from "../../kinematics/AutoMovieEngineKinematicsJointRotation";
import type { ISource as IPrepareHingedChainSourceSource } from "../hinged-arm-fit/prepare-hinged-chain-source/ISource";

import type { IProximalAngles } from "./IProximalAngles";
import type { IProximal } from "./IProximal";

/**
 * Prepare the root's and the mid joint's clinical angles of a swivel's pose
 * before the range of motion applies, each decomposed on its prepared basis in
 * its own domain.
 */
export function prepareProximalAngles(
  source: Omit<IAutoMovieFitChainToTargetProps, "target">,
  { prepared, upperBasis, lowerBasis }: IPrepareHingedChainSourceSource,
): IProximalAngles {
  const { upper, lower } = source.chain;
  const decomposeUpper: (
    q: IAutoMovieQuaternion,
  ) => IAutoMovieResolvedJointAngles =
    AutoMovieEngineKinematicsJointRotation.prepareDecomposeJointRotation(
      upperBasis,
      source.restFrames?.[upper],
      prepared.upperDomain,
    );
  const decomposeLower: (
    q: IAutoMovieQuaternion,
  ) => IAutoMovieResolvedJointAngles =
    AutoMovieEngineKinematicsJointRotation.prepareDecomposeJointRotation(
      lowerBasis,
      source.restFrames?.[lower],
      prepared.lowerDomain,
    );
  return (posed: AutoMovieEngineHingedArmSwivel.IPoseResult): IProximal => ({
    upper: { bone: upper, ...decomposeUpper(posed.upper) },
    lower: { bone: lower, ...decomposeLower(posed.lower) },
  });
}
