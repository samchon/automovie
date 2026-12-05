import type { IAutoMovieBone, IAutoMovieJointRotationDomain, IAutoMovieQuaternion } from "@automovie/interface";
import { AutoMovieEngineDefaultJointAxes } from "../../kinematics/AutoMovieEngineDefaultJointAxes";
import { AutoMovieEngineKinematics } from "../../kinematics/AutoMovieEngineKinematics";

import { AutoMovieEngineMotionPlanting } from "../../motion/AutoMovieEngineMotionPlanting";

/**
 * What a parent-child two-bone chain's articulation-free frames depend on in
 * the rig alone, read once for a rig and placed under any pose by
 * `preparePlaceChainPlant`.
 */
export function plantingPrepareChainConstants(
  props: AutoMovieEngineMotionPlanting.IPrepareChainConstantsProps,
): AutoMovieEngineMotionPlanting.IChainConstants | null {
  const { chain }: AutoMovieEngineMotionPlanting.IPrepareChainConstantsProps =
    props;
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
    constraint: AutoMovieEngineKinematics.getConstraint(
      chain.upper,
      upper.constraint ?? null,
    ),
  };
  const lowerDomain: IAutoMovieJointRotationDomain = {
    bone: chain.lower,
    constraint: AutoMovieEngineKinematics.getConstraint(
      chain.lower,
      lower.constraint ?? null,
    ),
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
    hinge: AutoMovieEngineKinematics.normalizeJointAxes(
      props.jointAxes?.[chain.lower] ?? AutoMovieEngineDefaultJointAxes,
      "prepareChainConstants axes",
    ).flexion,
    upperDomain,
    lowerDomain,

    // The fit's rig-only readers over the same rest records and tables.
    rig: AutoMovieEngineMotionPlanting.prepareChainRigConstants(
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
