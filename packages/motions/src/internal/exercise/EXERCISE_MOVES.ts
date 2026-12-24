import { ARMS_AHEAD } from "./ARMS_AHEAD";
import type { IExerciseMove } from "./IExerciseMove";
import { bothKnees } from "./shapes/bothKnees";
import { rangeShare } from "./shapes/rangeShare";

/** Both knees square over a long step, the trunk nearly upright. */
const LUNGED = { pitch: 10, joints: bothKnees(90) } as const;

/** Bent arms that swing against the working leg, the other arm ahead. */
const RUNNING_ARMS = {
  leftUpperArm: { flexion: 45, abduction: 10 },
  leftLowerArm: { flexion: 85 },
  rightUpperArm: { flexion: -25, abduction: 10 },
  rightLowerArm: { flexion: 85 },
} as const;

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
        ...LUNGED.joints, ...ARMS_AHEAD,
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
