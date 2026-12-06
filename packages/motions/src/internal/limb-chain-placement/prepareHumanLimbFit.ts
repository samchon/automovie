import {
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineMotionKinematics,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieFitChainToTargetProps,
  IAutoMovieHumanLimbGoal,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMoviePlantChain,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieSwivelNear,
} from "@automovie/interface";

import { prepareHumanBendSearchStrainOf } from "../bend-search/prepareHumanBendSearchStrainOf";

/**
 * Prepare a limb's chain fits once for every source pose and goal of one fit
 * operation: the engine's limb (`prepareSeededChainFitLimb`) fixes the rig's
 * clinical axes, the chain's constants, the fit's rig-only readers and the
 * hinged placer once, and each call reads only its pose, its goal and the
 * caller's resolved frames, as Tolani, Goswami and Badler (2000, sections
 * 3.2.3-3.2.4) fix a limb's geometry once and place each target in closed
 * form. The workspace is placed from the frame of the chain root's parent in
 * the caller's resolved frames where given.
 */
export function prepareHumanLimbFit(
  body: IAutoMovieMotionHumanBody,
  chain: IAutoMoviePlantChain,
): (
  pose: IAutoMoviePose,
  goal: IAutoMovieHumanLimbGoal,
  obstruction?: IAutoMovieFitChainToTargetProps["obstruction"],
  near?: IAutoMovieSwivelNear,
  authored?: IAutoMovieResolvedBones,
) => AutoMovieEngineMotionKinematics.ISeededChainFitWorkspace {
  const hand: boolean =
    chain.effector === "leftHand" || chain.effector === "rightHand";
  const side: AutoMovieHumanSide =
    chain.upper === "leftUpperArm" || chain.upper === "leftUpperLeg"
      ? "left"
      : "right";
  const upper = prepareAngles(chain.upper);
  const lower = prepareAngles(chain.lower);
  const strainOf: IStrainOf | undefined = hand
    ? prepareStrain(body, side)
    : undefined;
  const limb: ReturnType<
    typeof AutoMovieEngineMotionKinematics.prepareSeededChainFitLimb
  > = AutoMovieEngineMotionKinematics.prepareSeededChainFitLimb(
    {
      skeleton: body.skeleton,
      chain,
      topology: body.topology,
      jointAxes: AutoMovieEngineHumanoidJointAxes,
      restFrames: AutoMovieEngineHumanoidRestFrame,
    },
    body.poseResolution,
  );
  return (
    pose: IAutoMoviePose,
    goal: IAutoMovieHumanLimbGoal,
    obstruction?: IAutoMovieFitChainToTargetProps["obstruction"],
    near?: IAutoMovieSwivelNear,
    authored?: IAutoMovieResolvedBones,
  ): AutoMovieEngineMotionKinematics.ISeededChainFitWorkspace => {
    // A continued fit keeps its seed's basin. An uncontinued arm may instead
    // rank its own legal swivels by the same joint strain as Bend.solve.
    const strain: ReturnType<IStrainOf> =
      goal.elbow === "strain" && near === undefined && strainOf !== undefined
        ? strainOf(goal.rotation)
        : null;
    return limb(pose, {
      bend: goal.bend,
      ...(goal.rotation === undefined ? {} : { effectorRotation: goal.rotation }),
      ...(obstruction === undefined ? {} : { obstruction }),
      ...(near === undefined ? {} : { near }),
      ...(strain === null ? {} : { strain }),
      // A middle joint placed by the law supplies the initial swivel.
      ...(goal.bendPlaced === true || goal.elbow === "placed"
        ? { placed: true }
        : {}),
      // A reference of no weight decides nothing and remains absent.
      ...(goal.reference === undefined || goal.reference.weight === 0
        ? {}
        : {
            reference: {
              upper: upper(goal.reference.upper),
              lower: lower(goal.reference.lower),
              ...(goal.reference.weight === undefined
                ? {}
                : { weight: goal.reference.weight }),
            },
          }),
      ...(authored === undefined ? {} : { authored }),
    });
  };
}

type IStrainOf = (
  rotation: IAutoMovieQuaternion | undefined,
) => NonNullable<IAutoMovieFitChainToTargetProps["strain"]> | null;

function prepareStrain(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): IStrainOf {
  try {
    return prepareHumanBendSearchStrainOf(body, side) ?? (() => null);
  } catch (error) {
    // The old fit checks this chart only for a free strain-ranked arm.
    return (): never => {
      throw error;
    };
  }
}

/**
 * A bone's record at the current clinical reference in degrees.
 */
function prepareAngles(
  bone: AutoMovieHumanoidBone,
): (of: readonly [number, number, number]) => IAutoMovieJointPose {
  return (of: readonly [number, number, number]): IAutoMovieJointPose => ({
    bone,
    flexion: of[0],
    abduction: of[1],
    twist: of[2],
  });
}
