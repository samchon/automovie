import type {
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * A pose as a posture at the origin with a heading.
 * Parameter position: The pose.
 * Parameter yaw: The heading, degrees.
 * Parameter mirror: Whether to roll to the right instead of the left.
 * Returns: The posture, its root at the origin.
 */
export function at(
  position: IAutoMovieMotionHumanLieDown.IPose,
  yaw: number,
  mirror: boolean,
): IAutoMovieMotionHumanPosture {
  return {
    root: { x: 0, y: 0, z: 0 },
    yaw,
    pitch: position.pitch,
    roll: mirror ? -position.roll : position.roll,
    joints: position.joints,
    limbs: {},
  };
}
