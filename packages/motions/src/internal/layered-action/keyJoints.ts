import type {
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * Key some joints at an instant in the entered frame, where every joint left out
 * keeps its entered angle.
 */
export function keyJoints<Instant extends string>(
  time: Instant,
  joints: IAutoMovieMotionHumanPosture["joints"] = {},
): IAutoMovieMotionHumanPose.IKey<Instant> {
  return {
    time,
    posture: {
      root: { x: 0, y: 0, z: 0 },
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints,
      limbs: {},
    },
  };
}
