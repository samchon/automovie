import type {
  AutoMovieHumanoidBone,
  IAutoMovieBone,
  IAutoMovieJointAxes,
  IAutoMovieJointRotationDomain,
  IAutoMoviePlantChain,
  IAutoMoviePrepareChainConstants,
  IAutoMovieQuaternion,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
} from "@automovie/interface";

import { AutoMovieEngineDefaultJointAxes } from "../../kinematics/AutoMovieEngineDefaultJointAxes";
import {
  normalizeJointAxesKinematics,
} from "../../kinematics/internal/normalizeJointAxesKinematics";
import {
  getConstraintKinematics,
} from "../../rom/internal/getConstraintKinematics";
import {
  prepareChainRigConstantsMotionPlanting,
} from "./prepareChainRigConstantsMotionPlanting";

/*
 * What a parent-child two-bone chain's articulation-free frames depend on in
 * the rig alone, read once for a rig and placed under any pose by
 * `placeChainPlant`.
 *
 * `prepareChainPlant` recovers the same values from forward kinematics of the
 * pose with the chain's two joints left out: with no articulation, the mid bone
 * stands at its rest translation and rotation in the root bone's frame and the
 * end bone at its own in the mid bone's, whatever the pose above the chain.
 * Only the chain root's parent frame comes from the pose.
 *
 * The record also carries the fit's rig-only readers
 * (`prepareChainRigConstants`), built here over the same skeleton, axes and
 * rest frames, so that a chain placed from the record brings them to its fit
 * instead of the fit building them again.
 * Parameter props: The rig, the chain and the clinical axes and rest frames the fit
 * reads.
 * Returns: The constants; null when a bone is missing or the chain is not
 * parent to child twice (a chain with a fixed bone between two of its own
 * keeps `prepareChainPlant`).
 */
export function prepareChainConstantsMotionPlanting(
  props: IPrepareChainConstantsProps,
): IAutoMoviePrepareChainConstants.IConstants | null {
  const { chain }: IPrepareChainConstantsProps = props;
  let upper: IAutoMovieBone | undefined;
  let lower: IAutoMovieBone | undefined;
  let effector: IAutoMovieBone | undefined;
  for (const bone of props.skeleton.bones)
    if (bone.bone === chain.upper) upper = bone;
    else if (bone.bone === chain.lower) lower = bone;
    else if (bone.bone === chain.effector) effector = bone;
  if (upper === undefined || lower === undefined || effector === undefined)
    return null;
  if (lower.parent !== chain.upper || effector.parent !== chain.lower)
    return null;
  const upperDomain: IAutoMovieJointRotationDomain = {
    bone: chain.upper,
    constraint: getConstraintKinematics(chain.upper, upper.constraint ?? null),
  };
  const lowerDomain: IAutoMovieJointRotationDomain = {
    bone: chain.lower,
    constraint: getConstraintKinematics(chain.lower, lower.constraint ?? null),
  };
  const effectorBaseRotation: IAutoMovieQuaternion = {
    ...effector.rest.rotation,
  };
  return {
    chain,
    parent: upper.parent,
    upperTranslation: { ...upper.rest.translation },
    upperRotation: { ...upper.rest.rotation },
    lowerOffset: { ...lower.rest.translation },
    lowerRotation: { ...lower.rest.rotation },
    effectorOffset: { ...effector.rest.translation },
    effectorBaseRotation,
    hinge: normalizeJointAxesKinematics(
      props.jointAxes?.[chain.lower] ?? AutoMovieEngineDefaultJointAxes,
      "prepareChainConstants axes",
    ).flexion,
    upperDomain,
    lowerDomain,

    // The fit's rig-only readers over the same rest records and tables.
    rig: prepareChainRigConstantsMotionPlanting(
      {
        skeleton: props.skeleton,
        chain,
        jointAxes: props.jointAxes,
        restFrames: props.restFrames,
      },
      {
        upperDomain,
        lowerDomain,
        effectorBaseRotation,
        lowerOffset: lower.rest.translation,
        lowerRotation: lower.rest.rotation,
        effectorOffset: effector.rest.translation,
      },
    ),
  };
}

interface IPrepareChainConstantsProps {
  /*
   * The rig, unchanged for the record's life.
   */
  skeleton: IAutoMovieSkeleton;

  /*
   * The chain: its root, mid and end bones.
   */
  chain: IAutoMoviePlantChain;

  /*
   * The merged clinical axes the fit reads the mid joint's hinge by.
   */
  jointAxes?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>;

  /*
   * The rest frames every fit of a chain placed from this record passes; the
   * record's fit readers (`rig`) are built for them.
   */
  restFrames?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>;
}
