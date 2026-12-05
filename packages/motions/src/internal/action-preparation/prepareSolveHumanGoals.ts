import { AutoMovieEngineTransform } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedFits,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import { HUMAN_POSTURE_LIMBS } from "../body-kinematics/HUMAN_POSTURE_LIMBS";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { prepareFitHumanPosture } from "../body-kinematics/prepareFitHumanPosture";
import type { IProps as IPrepareSolveHumanGoalsProps } from "./prepare-solve-human-goals/IProps";
import type { ISolved as IPrepareSolveHumanGoalsSolved } from "./prepare-solve-human-goals/ISolved";

/**
 * Solve a posture's limb and digit goals on the body as its joints place it: an
 * arm placed at its seed, a leg continued from its own, both arms as one pair,
 * the digits last.
 *
 * Legs that hold still keep their fit.
 */
export function prepareSolveHumanGoals(
  body: IAutoMovieMotionHumanBody,
  ownedPairJoints: boolean,
): (props: IPrepareSolveHumanGoalsProps) => IPrepareSolveHumanGoalsSolved {
  const limbs: readonly ILimb[] = HUMAN_POSTURE_LIMBS.map(
    (limb: AutoMovieHumanLimb): ILimb => ({
      limb,
      arm: limb === "leftArm" || limb === "rightArm",
    }),
  );
  const pose: ReturnType<typeof preparePosed> = preparePosed(body);
  const fit: ReturnType<typeof prepareFitHumanPosture> =
    prepareFitHumanPosture(body, undefined, {
      assembled: true,
      ownedPairJoints,
    });
  return (
    props: IPrepareSolveHumanGoalsProps,
  ): IPrepareSolveHumanGoalsSolved => {
    const open: IAutoMovieMotionHumanPosture["limbs"] = {};
    const plants: IAutoMovieMotionHumanPosture["limbs"] = {};
    for (const { limb, arm } of limbs) {
      const goal: IAutoMovieHumanLimbGoal | undefined = props.limbs[limb];
      if (goal === undefined) continue;
      if (goal.planted === true) plants[limb] = goal;
      if (props.legs === undefined || arm) open[limb] = goal;
    }
    const fitted: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
      fit(
        {
          posture: props.read,
          pose: pose(props.posture, props.legs),
          limbs: open,
        },
        props.near,
      );
    return {
      plants,
      seeds: { ...fitted.seeds, ...props.legs?.seeds },
      pose: fitted.pose,
    };
  };
}

/**
 * A limb, and whether it is an arm.
 */
interface ILimb {
  /** The limb. */
  limb: AutoMovieHumanLimb;

  /** Whether it is an arm. */
  arm: boolean;
}

/**
 * The posture read as a pose, its legs at their prepared fit when it stands.
 */
function preparePosed(
  body: IAutoMovieMotionHumanBody,
): (
  posture: IAutoMovieMotionHumanPosture,
  legs: IAutoMovieMotionHumanPreparedFits.ILegs | undefined,
) => IAutoMoviePose {
  const { id, bones }: IAutoMovieMotionHumanBody["skeleton"] = body.skeleton;
  return (
    posture: IAutoMovieMotionHumanPosture,
    legs: IAutoMovieMotionHumanPreparedFits.ILegs | undefined,
  ): IAutoMoviePose => ({
    skeleton: id,
    root: AutoMovieEngineTransform.of(
      posture.root,
      humanPostureHeading(posture),
    ),
    joints: bones.map(
      ({ bone }: IAutoMovieBone, i: number): IAutoMovieJointPose =>
        legs?.joints[i] ?? {
          bone,
          flexion: posture.joints[bone]?.[0] ?? 0,
          abduction: posture.joints[bone]?.[1] ?? 0,
          twist: posture.joints[bone]?.[2] ?? 0,
        },
    ),
  });
}
