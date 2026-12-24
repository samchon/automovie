import type {
  IAutoMovieBone,
  IAutoMovieChainBone,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieSkeletonPoseResolution,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../../math/algebra/AutoMovieGeometryQuaternion";
import { prepareComposer } from "../resolve-prepared-chain-lower/prepareComposer";
import type { IProps } from "./IProps";

/**
 * Recover an admitted chain's fixed frame, reusing a completed lower inverse
 * when available. Completed FK must have admitted the same end articulation
 * and unchanged non-chain records. The caller owns remaining upper/mid
 * admission and must have admitted strict upper-to-mid-to-end ancestry. An
 * optional raw operation reader shares pure exact-angle factors while
 * preserving current clinical/frame reads; missing end records still use
 * identity without admitting any clinical basis. An optional genuine
 * poseResolution must own this exact unchanged rig and mappings; it actually
 * admits the last joint through the same convention and operation rows used
 * by preceding prepared FK, returning a fresh value.
 *
 * States completed end/non-chain admission, the caller's remaining chain
 * admission, strict ancestry and exact optional-inverse identity. Full FK
 * gives endWorld = lowerWorld * fixedFrame * endArticulation, so left
 * multiplication by lowerWorld inverse and right multiplication by the last
 * end articulation inverse recover the fixed frame. The same recovery serves
 * preparation and the checked standalone entry, with no repeated FK or
 * ancestry scan after preparation's admission. Skeleton-declared axes
 * override the host table and the last actual end articulation is removed;
 * unchanged intermediate transforms remain in the recovered frame. One O(J)
 * last-record scan, at most one O(B) bone lookup and one actual clinical
 * conversion plus constant quaternion recovery; raw readers share pure
 * factors and a genuine prepared rig may share its actual completed
 * same-valued joint. Preparation reuses its lower inverse without another FK.
 * Runtime speedup is unmeasured. Borrows completed frames/lower inverse. Raw
 * readers retain original current-input admission, while the genuine
 * immutable producer shares exact convention-owned completed conversion after
 * rechecking the actual joint. An absent end still admits no basis. Returns
 * one derived quaternion and retains no inputs, map, rig, handle or task
 * after return.
 */
export function prepareFromPrepared(
  props: IProps,
  poseResolution?: IAutoMovieSkeletonPoseResolution.IRig,
): (
  pose: IAutoMoviePose,
  lower: IAutoMovieChainBone,
  end: IAutoMovieChainBone,
  inverseLower?: IAutoMovieQuaternion,
) => IAutoMovieQuaternion {
  const { effector } = props.chain;
  const compose: (joint: IAutoMovieJointPose) => IAutoMovieQuaternion =
    poseResolution !== undefined
      ? (joint: IAutoMovieJointPose): IAutoMovieQuaternion =>
          poseResolution.joint(joint)
      : prepareComposer(
          {
            jointAxes: {
              [effector]:
                props.skeleton.bones.find(
                  (bone: IAutoMovieBone): boolean => bone.bone === effector,
                )?.axes ?? props.jointAxes?.[effector],
            },
            restFrames: props.restFrames,
          },
          effector,
        );
  return (
    pose: IAutoMoviePose,
    lower: IAutoMovieChainBone,
    end: IAutoMovieChainBone,
    inverseLower?: IAutoMovieQuaternion,
  ): IAutoMovieQuaternion => {
    let joint: IAutoMovieJointPose | undefined;
    for (const candidate of pose.joints)
      if (candidate.bone === effector) joint = candidate;
    const articulation: IAutoMovieQuaternion =
      joint === undefined
        ? AutoMovieGeometryQuaternion.identity()
        : compose(joint);
    return AutoMovieGeometryQuaternion.multiply(
      AutoMovieGeometryQuaternion.multiply(
        inverseLower ??
          AutoMovieGeometryQuaternion.inverse(lower.worldRotation),
        end.worldRotation,
      ),
      AutoMovieGeometryQuaternion.inverse(articulation),
    );
  };
}
