import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import { preparePoseResolution } from "../kinematics/forward-kinematics/preparePoseResolution";
import { lastChainJoints } from "../motion-chain/lastChainJoints";
import { prepareChainFitWorkspace } from "../motion-chain/prepareChainFitWorkspace";
import { prepareSeededChainFitLimb } from "../motion-chain/prepareSeededChainFitLimb";
import { prepareSolveChainFit } from "../motion-chain/prepareSolveChainFit";
import type { IContactEffector } from "./IContactEffector";
import type { ICorrectFrameFixed } from "./ICorrectFrameFixed";
import type { ICorrectFrameMoment } from "./ICorrectFrameMoment";
import type { ICorrectedFrame } from "./ICorrectedFrame";
import type { IEffectorResidual } from "./IEffectorResidual";
import type { IFramePin } from "./IFramePin";
import { NOOP_EPSILON } from "./NOOP_EPSILON";

/**
 * Prepare the correction of keyframes on one rig.
 * Returns: The re-solve of one keyframe's pinned limbs, with each effector's
 * residual. A limb already on its pin, or one whose chain is geometrically
 * degenerate, is left exactly as authored.
 */
export function prepareCorrectFrame(
  fixed: ICorrectFrameFixed,
): (moment: ICorrectFrameMoment) => ICorrectedFrame {
  const { effectors, skeleton, topology, jointAxes, restFrames } = fixed;
  // The same FK reads the displaced pins and supplies the parent frames
  // from which the prepared chains place their roots.
  const requested: Set<AutoMovieHumanoidBone> = new Set();
  const limbs: ReturnType<typeof prepareSeededChainFitLimb>[] = effectors.map(
    (
      { chain, effector }: IContactEffector,
    ): ReturnType<typeof prepareSeededChainFitLimb> => {
      requested.add(effector);
      const parent: AutoMovieHumanoidBone | null | undefined = skeleton.bones.find(
        (bone: IAutoMovieBone): boolean => bone.bone === chain.upper,
      )?.parent;
      if (parent !== undefined && parent !== null) requested.add(parent);
      return prepareSeededChainFitLimb({
        skeleton, topology, jointAxes, restFrames, chain,
      });
    },
  );
  const resolve: (pose: IAutoMoviePose) => IAutoMovieResolvedBones =
    preparePoseResolution(
      skeleton,
      jointAxes,
      restFrames,
      topology,
      [...requested],
      true,
    );
  return (moment: ICorrectFrameMoment): ICorrectedFrame => {
    const { keyframe, pins } = moment;
    if (pins.length === 0) return { keyframe, residuals: [] };

    let pose: IAutoMoviePose = keyframe.pose;
    let resolved: IAutoMovieResolvedBones = resolve(pose);
    for (const { place, target } of pins) {
      const { bone, chain }: IContactEffector = effectors[place]!;
      const current: IAutoMovieVector3 = resolved[bone]!.worldPosition;
      if (AutoMovieCoreVector3.distance(current, target) <= NOOP_EPSILON)
        continue;
      const { referencePose } = moment;
      const reference: ReturnType<typeof lastChainJoints> | undefined = referencePose === undefined
        ? undefined
        : lastChainJoints(referencePose, chain);
      // The raw fit uses the first clinical record but the last articulation.
      // Only pass the two-record reference when it represents both readings.
      const raw: boolean = referencePose !== undefined && reference !== undefined && (
        referencePose.joints.find((joint: IAutoMovieJointPose): boolean => joint.bone === chain.upper) !== reference.upper ||
        referencePose.joints.find((joint: IAutoMovieJointPose): boolean => joint.bone === chain.lower) !== reference.lower
      );
      const fitted: IAutoMoviePose = prepareSolveChainFit(
        raw
          ? prepareChainFitWorkspace(
              { skeleton, pose, chain, topology, jointAxes, restFrames, referencePose },
              () => resolved,
            )
          : limbs[place]!(pose, { authored: resolved, reference }),
      )(target).pose;
      if (fitted === pose) continue;
      pose = fitted;
      resolved = resolve(pose);
    }

    return {
      keyframe: pose === keyframe.pose ? keyframe : { ...keyframe, pose },
      residuals: pins.map(
        ({ place, target }: IFramePin): IEffectorResidual => ({
          place,
          residual: AutoMovieCoreVector3.distance(
            resolved[effectors[place]!.bone]!.worldPosition,
            target,
          ),
        }),
      ),
    };
  };
}
