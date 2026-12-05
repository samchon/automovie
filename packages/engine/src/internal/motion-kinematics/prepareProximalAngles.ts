import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointAxes,
  IAutoMoviePreparedChainPlant,
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
} from "@automovie/interface";

import type { AutoMovieEngineHingedArmSwivel } from "../../kinematics/AutoMovieEngineHingedArmSwivel";
import { AutoMovieEngineKinematicsJointRotation } from "../../kinematics/AutoMovieEngineKinematicsJointRotation";
import type { IProximal } from "./IProximal";
import type { IProximalAngles } from "./IProximalAngles";

/**
 * Prepare the root's and the mid joint's clinical angles of a swivel's pose
 * before the range of motion applies, each decomposed on its prepared basis in
 * its own domain. Every input is the rig's, so a limb prepares it once.
 */
export function prepareProximalAngles(
  props: Pick<IAutoMovieFitChainToTargetProps, "chain" | "restFrames">,
  domains: Pick<IAutoMoviePreparedChainPlant, "upperDomain" | "lowerDomain">,
  upperBasis: IAutoMovieJointAxes,
  lowerBasis: IAutoMovieJointAxes,
): IProximalAngles {
  const { upper, lower } = props.chain;
  const decomposeUpper: (
    q: IAutoMovieQuaternion,
  ) => IAutoMovieResolvedJointAngles =
    AutoMovieEngineKinematicsJointRotation.prepareDecomposeJointRotation(
      upperBasis,
      props.restFrames?.[upper],
      domains.upperDomain,
    );
  const decomposeLower: (
    q: IAutoMovieQuaternion,
  ) => IAutoMovieResolvedJointAngles =
    AutoMovieEngineKinematicsJointRotation.prepareDecomposeJointRotation(
      lowerBasis,
      props.restFrames?.[lower],
      domains.lowerDomain,
    );
  return (posed: AutoMovieEngineHingedArmSwivel.IPoseResult): IProximal => ({
    upper: { bone: upper, ...decomposeUpper(posed.upper) },
    lower: { bone: lower, ...decomposeLower(posed.lower) },
  });
}
