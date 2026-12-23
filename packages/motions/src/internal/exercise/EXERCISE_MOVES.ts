import type {
  IAutoMovieMotionHumanExercise,
  IAutoMovieMotionHumanPose,
} from "@automovie/interface";

import { bothArms, bothKnees, hanging, rangeShare } from "./exerciseShapes";
import type { IExerciseMove } from "./IExerciseMove";

type Shape = IAutoMovieMotionHumanPose.IBodyShape;

/** Standing with straight arms at the sides. */
const STOOD: Shape = { pitch: 0, joints: { ...bothKnees(0), ...hanging(0) } };

/** Straight arms level ahead, a counterweight for the hips. */
const AHEAD = bothArms({ flexion: 90, abduction: 0 }, 0);

/** Both knees square over a long step, the trunk nearly upright. */
const LUNGED = { pitch: 10, joints: bothKnees(90) } as const;

/** Bent arms that swing against the working leg, the other arm ahead. */
const RUNNING_ARMS = {
  leftUpperArm: { flexion: 45, abduction: 10 }, leftLowerArm: { flexion: 85 },
  rightUpperArm: { flexion: -25, abduction: 10 }, rightLowerArm: { flexion: 85 },
} as const;

/** The arms thrown up and out over the head as the feet fly apart. */
const THROWN = bothArms({ flexion: 0, abduction: 150 }, 15);

/** The arms beside the thighs as the feet come together. */
const CLOSED = bothArms({ flexion: 0, abduction: 20 }, 10);

/**
 * A squat to each depth. The thighs stand 60, 45 and 0 degrees above the horizontal, the
 * shank leans ahead by what the knee folds beyond that.
 */
export const SQUATS = {
  quarter: { lowers: "out", rest: STOOD, effort: { pitch: 15, joints: { ...bothKnees(50), ...AHEAD } } },
  half: { lowers: "out", rest: STOOD, effort: { pitch: 25, joints: { ...bothKnees(70), ...AHEAD } } },
  parallel: { lowers: "out", rest: STOOD, effort: { pitch: 40, joints: { ...bothKnees(125), ...AHEAD } } },
} as const satisfies Readonly<Record<IAutoMovieMotionHumanExercise.Depth, IExerciseMove>>;

/** The stepping and jumping exercises, stated for the right side. */
export const EXERCISE_MOVES = {
  lunge: { lowers: "out", rest: "entered", effort: LUNGED },
  /** Over the right leg the trunk turns right with both arms reaching ahead. */
  lungeTwist: {
    lowers: "out",
    rest: "entered",
    effort: {
      ...LUNGED,
      joints: {
        ...LUNGED.joints, ...AHEAD,
        spine: { twist: rangeShare(-0.8) }, chest: { twist: rangeShare(-0.8) },
      },
    },
  },
  splitSquat: { lowers: "out", rest: "entered", effort: LUNGED },
  /** The thigh comes level with the shank hanging from it. */
  highKnees: {
    lowers: "back",
    rest: "entered",
    effort: {
      pitch: 0,
      joints: { ...RUNNING_ARMS, rightUpperLeg: { flexion: 90 }, rightLowerLeg: { flexion: 90 } },
    },
  },
  /**
   * The heel swings up behind to the buttock. The knee folds to 130 degrees, its peak in
   * the swing of running (Novacheck 1998, Gait and Posture 7(1), 77-95).
   */
  buttKicks: {
    lowers: "back",
    rest: "entered",
    effort: {
      pitch: 0,
      joints: {
        ...RUNNING_ARMS,
        rightUpperLeg: { flexion: 10 }, rightLowerLeg: { flexion: 130 }, rightFoot: { flexion: rangeShare(-0.6) },
      },
    },
  },
} as const satisfies Readonly<Record<string, IExerciseMove>>;

/** The jumping jack: nearly straight in the air, bent to give and to drive on the floor. */
export const JUMPING_JACK = {
  together: { pitch: 0, joints: { ...bothKnees(6), ...CLOSED } },
  dip: { pitch: 5, joints: { ...bothKnees(60), ...CLOSED } },
  apart: { pitch: 0, joints: { ...bothKnees(6), ...THROWN } },
  apartDip: { pitch: 5, joints: { ...bothKnees(60), ...THROWN } },
} as const satisfies Readonly<Record<string, Shape>>;

/** The back's hold against a wall: both knees and the hips at right angles. */
export const WALL_SEATED: Shape = { pitch: 0, joints: bothKnees(90) };
