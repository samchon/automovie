import type { IAutoMovieMotionHumanPose } from "@automovie/interface";

type Shape = IAutoMovieMotionHumanPose.IBodyShape;

const HOOK: Shape = {
  pitch: -90,
  joints: {
    leftUpperLeg: { flexion: 55 },
    rightUpperLeg: { flexion: 55 },
    leftLowerLeg: { flexion: 110 },
    rightLowerLeg: { flexion: 110 },
  },
};

const BICYCLE: Shape = {
  pitch: -75,
  joints: {
    spine: { flexion: 20, twist: 10 },
    chest: { flexion: 15, twist: 35 },
    leftUpperLeg: { flexion: 95 },
    leftLowerLeg: { flexion: 95 },
    rightUpperLeg: { flexion: 20 },
    rightLowerLeg: { flexion: 10 },
  },
};

const VSIT: Shape = {
  pitch: -40,
  joints: {
    leftUpperLeg: { flexion: 75 },
    rightUpperLeg: { flexion: 75 },
    leftLowerLeg: { flexion: 90 },
    rightLowerLeg: { flexion: 90 },
  },
};

const TWIST: Shape = {
  ...VSIT,
  joints: {
    ...VSIT.joints,
    spine: { twist: -10 },
    chest: { twist: -35 },
  },
};

/**
 * The shapes on the mat that more than one scene plays, in degrees.
 *
 * @todo The mat sets are the only exercises whose shapes the caller has to
 *   give. Once `AutoMovieMotionHumanMat.crunch` and its kind play their own
 *   shapes from their names, as `AutoMovieMotionHumanWorkout.workout` does,
 *   the scenes name the exercise and this table goes.
 */
export const MAT_SHAPES = {
  /** On the back, the knees up and the soles flat. */
  hook: HOOK,

  /** The trunk curled and turned to one knee drawn in, the other leg out. */
  bicycle: BICYCLE,

  /** Seated, leant back, with the feet off the floor. */
  vSit: VSIT,

  /** The same seat with the trunk turned to the right. */
  twist: TWIST,
} as const;
