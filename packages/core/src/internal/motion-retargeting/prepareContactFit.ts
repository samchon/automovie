import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointConstraint,
  IAutoMoviePlantChain,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieSkeleton,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import { AutoMovieCoreBoneIndex } from "../../kinematics/skeleton/AutoMovieCoreBoneIndex";
import { AutoMovieCoreHingedArmSwivel } from "../../kinematics/inverse/AutoMovieCoreHingedArmSwivel";
import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import { indexSkeletonTopology } from "../kinematics/forward-kinematics/indexSkeletonTopology";
import { lastChainJoints } from "../motion-chain/lastChainJoints";
import { prepareSeededChainFitLimb } from "../motion-chain/prepareSeededChainFitLimb";
import { prepareSolveChainFit } from "../motion-chain/prepareSolveChainFit";
import { readFittedChainSeed } from "../motion-chain/readFittedChainSeed";
import type { IContactRig } from "./IContactRig";
import { NOOP_EPSILON } from "./NOOP_EPSILON";
import { prepareBoneMap } from "./prepareBoneMap";

/** Every turn, so that only the limb's lengths bound it. */
const FREE: IAutoMovieJointConstraint = {
  flexion: { min: -180, max: 180 },
  abduction: { min: -180, max: 180 },
  twist: { min: -180, max: 180 },
};

/**
 * Prepare one limb's fit to a foot or hand frame, and the cause of a fit that
 * misses it.
 *
 * The clip's own joints at that instant are the reference: among the swivels the
 * joints admit, the search starts at the clip's and keeps the one nearest to it.
 * Each frame is therefore solved on its own and still follows its neighbours.
 */
export function prepareContactFit(
  rig: IContactRig,
  chain: IAutoMoviePlantChain,
): {
  solve: (
    pose: IAutoMoviePose,
    bones: IAutoMovieResolvedBones,
    goal: IAutoMovieRigidTransform,
  ) => IAutoMoviePose;
  explain: (
    pose: IAutoMoviePose,
    bones: IAutoMovieResolvedBones,
    goal: IAutoMovieRigidTransform,
    budget: number,
  ) => "unreachable" | "range" | "solver";
} {
  const bind = (
    skeleton: IAutoMovieSkeleton,
  ): ReturnType<typeof prepareSeededChainFitLimb> =>
    prepareSeededChainFitLimb({
      ...rig,
      skeleton,
      topology: indexSkeletonTopology(skeleton),
      chain,
    });
  const limb: ReturnType<typeof bind> = bind(rig.skeleton);
  const length = (name: AutoMovieHumanoidBone): number =>
    AutoMovieCoreVector3.length(
      rig.skeleton.bones.find(
        ({ bone }: IAutoMovieBone): boolean => bone === name,
      )!.rest.translation,
    );
  const upper: number = length(chain.lower);
  const lower: number = length(chain.effector);
  const read = (
    pose: IAutoMoviePose,
    bones: IAutoMovieResolvedBones,
    { position, rotation }: IAutoMovieRigidTransform,
    fit: ReturnType<typeof bind>,
  ): IAutoMoviePose => {
    const workspace: ReturnType<typeof fit> = fit(pose, {
      authored: bones,
      effectorRotation: rotation,
      reference: lastChainJoints(pose, chain),
    });
    const seed: IAutoMovieSwivelSeed | null = readFittedChainSeed(
      workspace,
      pose,
      position,
    );
    return prepareSolveChainFit(workspace)(
      position,
      seed === null
        ? undefined
        : { ...seed, steps: 180, tolerance: AutoMovieCoreHingedArmSwivel.RESOLUTION },
    ).pose;
  };
  return {
    solve: (pose, bones, goal): IAutoMoviePose =>
      read(pose, bones, goal, limb),
    explain: (pose, bones, goal, budget): "unreachable" | "range" | "solver" => {
      const span: number = AutoMovieCoreVector3.distance(
        bones[AutoMovieCoreBoneIndex[chain.upper]]!.worldPosition,
        goal.position,
      );
      if (
        span > upper + lower + NOOP_EPSILON ||
        span < Math.abs(upper - lower) - NOOP_EPSILON
      )
        return "unreachable";
      const loose: IAutoMovieSkeleton = {
        ...rig.skeleton,
        bones: rig.skeleton.bones.map(
          (bone: IAutoMovieBone): IAutoMovieBone =>
            bone.bone === chain.upper ||
            bone.bone === chain.lower ||
            bone.bone === chain.effector
              ? { ...bone, constraint: FREE }
              : bone,
        ),
      };
      const reached: IAutoMovieResolvedBones = prepareBoneMap(
        loose, undefined, rig.jointAxes, rig.restFrames, [chain.effector],
      )(read(pose, bones, goal, bind(loose)));
      return AutoMovieCoreVector3.distance(
        reached[AutoMovieCoreBoneIndex[chain.effector]]!.worldPosition,
        goal.position,
      ) <= budget
        ? "range"
        : "solver";
    },
  };
}
