import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointRotationDomain,
  IAutoMoviePreparedChainPlant,
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
  IAutoMovieSolvePreparedChainPlantProps,
  IAutoMovieSolvedChainPlant,
  IAutoMovieTwoBoneArticulation,
} from "@automovie/interface";

import {
  decomposeJointRotationKinematics,
} from "../../kinematics/internal/decomposeJointRotationKinematics";
import {
  decomposeJointRotationOnBasisKinematicsJointRotation,
} from "../../kinematics/internal/decomposeJointRotationOnBasisKinematicsJointRotation";
import {
  twoBoneChainArticulationKinematicsChains,
} from "../../kinematics/internal/twoBoneChainArticulationKinematicsChains";
import type { AutoMovieEngineMotionKinematics } from "../AutoMovieEngineMotionKinematics";

/*
 * Solve one prepared two-bone chain for a model-metre target and bend normal.
 * Return null when analytic articulation is unavailable; otherwise decompose
 * upper and lower rotations through the same prepared clinical domains used by
 * residual FK. An optional rig context must belong to these exact unchanged
 * axes, rest frames, skeleton and source preparation; it shares basis
 * admission, not a solve. A supplied target must be the actual
 * twoBoneChainArticulation.prepare source's target reader for these exact
 * unchanged resolved frames and point; it shares completed geometric
 * preparation, never a candidate articulation.
 */
export function solvePreparedChainPlantMotionPlanting(
  props: IAutoMovieSolvePreparedChainPlantProps,
  rig?: AutoMovieEngineMotionKinematics.IHingedChainFitRig,
  target?: twoBoneChainArticulationKinematicsChains.IPreparedTarget,
): IAutoMovieSolvedChainPlant | null {
  const { chain, upper, lower }: IAutoMoviePreparedChainPlant = props.prepared;

  const articulation: IAutoMovieTwoBoneArticulation | null =
    target === undefined
      ? twoBoneChainArticulationKinematicsChains.run({
          upper,
          lower,
          end: props.prepared.end,
          target: props.target,
          bendNormal: props.bendNormal,
        })
      : target.solve(props.bendNormal);
  if (articulation === null) return null;

  return {
    hinge: props.prepared.hinge,
    upper: {
      bone: chain.upper,
      ...angles(
        props,
        rig,
        chain.upper,
        articulation.upper,
        props.prepared.upperDomain,
      ),
    },
    lower: {
      bone: chain.lower,
      ...angles(
        props,
        rig,
        chain.lower,
        articulation.lower,
        props.prepared.lowerDomain,
      ),
    },
  };
}

/*
 * Keep each clinical decomposition at its original post-geometry site without a
 * new closure per candidate.
 */
function angles(
  props: IAutoMovieSolvePreparedChainPlantProps,
  rig: AutoMovieEngineMotionKinematics.IHingedChainFitRig | undefined,
  bone: AutoMovieHumanoidBone,
  rotation: IAutoMovieQuaternion,
  domain: IAutoMovieJointRotationDomain,
): IAutoMovieResolvedJointAngles {
  return rig === undefined
    ? decomposeJointRotationKinematics(
        rotation,
        props.jointAxes?.[bone],
        props.restFrames?.[bone],
        domain,
      )
    : decomposeJointRotationOnBasisKinematicsJointRotation.run(
        rotation,
        rig.jointBasis(bone, "decomposeJointRotation axes"),
        props.restFrames?.[bone],
        domain,
      );
}
