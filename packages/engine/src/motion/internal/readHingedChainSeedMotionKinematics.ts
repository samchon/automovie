import type {
  IAutoMovieFitChainToTargetProps,
  IAutoMovieHingedArmSwivel,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import { AutoMovieEngineHingedArmSwivel } from "../../kinematics/AutoMovieEngineHingedArmSwivel";
import {
  jointToQuaternionOnBasisKinematicsJointRotation,
} from "../../kinematics/internal/jointToQuaternionOnBasisKinematicsJointRotation";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { prepareHingedChainAt } from "./prepareHingedChainAt";

/*
 * The swivel and bend branch of a posed hinged chain, in the frame the fit's
 * seeds, `IAutoMovieSwivelNear` and `fitHingedChainAt` use.
 *
 * The branch is the one whose hinge articulation is nearest the given mid
 * joint's; the swivel is the root's turn about the root-to-target line past the
 * aim of that branch (`AutoMovieEngineHingedArmSwivel.read`); the twist is the mid joint's
 * own, where it has one. The request's target is the effector's place in the
 * posed chain.
 * Parameter props: The fit request, its target where the posed effector lies.
 * Parameter upper: The posed root joint, clinical degrees.
 * Parameter lower: The posed mid joint, clinical degrees.
 * Returns: The seed; null when the chain is not a hinged two-bone chain or is
 * degenerate.
 */
export function readHingedChainSeedMotionKinematics(
  props: IAutoMovieFitChainToTargetProps,
  upper: IAutoMovieJointPose,
  lower: IAutoMovieJointPose,
): IAutoMovieSwivelSeed | null {
  const at: prepareHingedChainAt.IPrepared | null = prepareHingedChainAt(props);
  if (at === null) return null;
  const root: IAutoMovieQuaternion = jointToQuaternionOnBasisKinematicsJointRotation.run(
    upper,
    at.upperBasis,
    props.restFrames?.[props.chain.upper],
  );
  const mid: IAutoMovieQuaternion = jointToQuaternionOnBasisKinematicsJointRotation.run(
    lower,
    at.lowerBasis,
    props.restFrames?.[props.chain.lower],
  );
  let branch: number = 0;
  let nearest: number = Infinity;
  at.branches.forEach(
    (stop: IAutoMovieHingedArmSwivel.IStop, index: number): void => {
      const apart: number = AutoMovieEngineQuaternion.angle(
        AutoMovieEngineHingedArmSwivel.pose(at.chain, stop.theta)(0).lower,
        mid,
      );
      if (apart < nearest) {
        nearest = apart;
        branch = index;
      }
    },
  );
  return {
    swivel: AutoMovieEngineHingedArmSwivel.read(at.chain, root, at.branches[branch]!.theta),
    branch,
    // The mid joint's distal twist, which a prescribed placement from the
    // seed places again and a fit continued from it keeps the basin of
    // (`IAutoMovieSwivelSeed.twist`).
    ...(typeof lower.twist === "number" ? { twist: lower.twist } : {}),
  };
}
