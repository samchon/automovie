import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMovieJointAxes,
  IAutoMoviePreparedChainPlant,
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
} from "@automovie/interface";

import type { AutoMovieGeometryHingedArmSwivel } from "../../kinematics/inverse/AutoMovieGeometryHingedArmSwivel";
import { AutoMovieGeometryKinematicsJointRotation } from "../../kinematics/joint/AutoMovieGeometryKinematicsJointRotation";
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
    AutoMovieGeometryKinematicsJointRotation.prepareDecomposeJointRotation(
      upperBasis,
      props.restFrames?.[upper],
      domains.upperDomain,
    );
  const decomposeLower: (
    q: IAutoMovieQuaternion,
  ) => IAutoMovieResolvedJointAngles =
    AutoMovieGeometryKinematicsJointRotation.prepareDecomposeJointRotation(
      lowerBasis,
      props.restFrames?.[lower],
      domains.lowerDomain,
    );
  return (posed: AutoMovieGeometryHingedArmSwivel.IPoseResult): IProximal => ({
    upper: { bone: upper, ...decomposeUpper(posed.upper) },
    lower: { bone: lower, ...decomposeLower(posed.lower) },
  });
}
