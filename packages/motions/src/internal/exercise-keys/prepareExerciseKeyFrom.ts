import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanJoints,
} from "@automovie/interface";

import { exerciseKeyStanding } from "./exerciseKeyStanding";

/**
 * Prepare a key from the whole body's part and the limbs' angles, on a body:
 * an arm's unstated abduction and elbow are the body's relaxed ones
 * (`stand.relaxed`).
 * Parameter body: The body.
 * Returns: The key of a trunk (the tilt, the turn, the lift and the spine),
 * the angles both sides share, and what the left and the right side have
 * instead.
 */
export function prepareExerciseKeyFrom(
  body: IAutoMovieMotionHumanBody,
): (
  trunk: IAutoMovieMotionHumanExerciseKey.ITrunk,
  both: IAutoMovieMotionHumanExerciseKey.ILimb,
  left?: IAutoMovieMotionHumanExerciseKey.ILimb,
  right?: IAutoMovieMotionHumanExerciseKey.ILimb,
) => IAutoMovieMotionHumanExerciseKey.IKey {
  const rest: IAutoMovieMotionHumanJoints.Angles = exerciseKeyStanding(
    body,
  ).joints;
  const leftArm: readonly [number, number, number] = rest.leftUpperArm!;
  const leftElbow: readonly [number, number, number] = rest.leftLowerArm!;
  const rightArm: readonly [number, number, number] = rest.rightUpperArm!;
  const rightElbow: readonly [number, number, number] = rest.rightLowerArm!;
  return (
    trunk: IAutoMovieMotionHumanExerciseKey.ITrunk,
    both: IAutoMovieMotionHumanExerciseKey.ILimb,
    left: IAutoMovieMotionHumanExerciseKey.ILimb = {},
    right: IAutoMovieMotionHumanExerciseKey.ILimb = {},
  ): IAutoMovieMotionHumanExerciseKey.IKey => {
    const joints: IAutoMovieMotionHumanJoints.Angles = { ...rest };
    const a: IAutoMovieMotionHumanExerciseKey.ILimb = { ...both, ...left };
    joints.leftUpperLeg = [a.hip ?? 0, a.spread ?? 0, a.turn ?? 0];
    joints.leftLowerLeg = [a.knee ?? 0, 0, 0];
    joints.leftFoot = [a.ankle ?? 0, 0, 0];
    joints.leftToes = [a.toes ?? 0, 0, 0];
    joints.leftUpperArm = [
      a.shoulder ?? 0,
      a.raise ?? leftArm[1],
      a.twist ?? 0,
    ];
    joints.leftLowerArm = [a.elbow ?? leftElbow[0], 0, 0];
    joints.leftHand = [a.wrist ?? 0, 0, 0];
    joints.leftShoulder = [0, a.shrug ?? 0, 0];
    const b: IAutoMovieMotionHumanExerciseKey.ILimb = { ...both, ...right };
    joints.rightUpperLeg = [b.hip ?? 0, b.spread ?? 0, b.turn ?? 0];
    joints.rightLowerLeg = [b.knee ?? 0, 0, 0];
    joints.rightFoot = [b.ankle ?? 0, 0, 0];
    joints.rightToes = [b.toes ?? 0, 0, 0];
    joints.rightUpperArm = [
      b.shoulder ?? 0,
      b.raise ?? rightArm[1],
      b.twist ?? 0,
    ];
    joints.rightLowerArm = [b.elbow ?? rightElbow[0], 0, 0];
    joints.rightHand = [b.wrist ?? 0, 0, 0];
    joints.rightShoulder = [0, b.shrug ?? 0, 0];
    joints.spine = trunk.spine ?? [0, 0, 0];
    joints.chest = trunk.chest ?? [0, 0, 0];
    joints.neck = [trunk.neck ?? 0, 0, 0];
    return {
      pitch: trunk.pitch ?? 0,
      roll: trunk.roll ?? 0,
      yaw: trunk.yaw ?? 0,
      lift: trunk.lift ?? 0,
      joints,
    };
  };
}
