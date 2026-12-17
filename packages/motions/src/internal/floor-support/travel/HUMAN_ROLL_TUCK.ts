import type { AutoMovieHumanoidBone } from "@automovie/interface";

/*
 * A forward or backward roll on the floor: the body crouches into a tuck over
 * its feet, rolls once round over its back as a ball rolls, without flight, and
 * rises from the tuck on its feet where the roll has carried it.
 *
 * The tuck is a set of joint angles (`TUCK`, provisional: the trunk and the
 * neck flexed, the hips and the knees folded, the arms round the shins).
 * The crouch keeps the ankle midpoint over its entry and the lowest collider
 * on the ground. During the turn the root advances by the exact integral
 * of the tucked body's support height. A change of supporting surface sets
 * the boundary between contact windows.
 *
 * The arms hold the shins. In a backward roll they do not keep the head off
 * the floor.
 */

/**
 * The tuck's joint angles, clinical degrees (provisional).
 */
export const HUMAN_ROLL_TUCK: Readonly<
  Partial<Record<AutoMovieHumanoidBone, readonly [number, number, number]>>
> = {
  spine: [30, 0, 0],
  chest: [30, 0, 0],
  neck: [35, 0, 0],
  head: [20, 0, 0],
  leftUpperLeg: [125, 0, 0],
  rightUpperLeg: [125, 0, 0],
  leftLowerLeg: [140, 0, 0],
  rightLowerLeg: [140, 0, 0],
  leftUpperArm: [70, 20, 0],
  rightUpperArm: [70, 20, 0],
  leftLowerArm: [60, 0, 0],
  rightLowerArm: [60, 0, 0],
};
