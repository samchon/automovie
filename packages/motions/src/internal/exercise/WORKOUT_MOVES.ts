import {
  AT_CHEST,
  BEHIND_NECK,
  CLOSED_HOLD,
  LOW_BLOCK,
  LOW_BLOCK_GATHERED,
  ON_COLLAR,
  ON_YOKE,
  RISING_BLOCK,
  RISING_BLOCK_GATHERED,
} from "./exerciseHands";
import { bothArms, bothKnees, hanging, overhead, rangeShare } from "./exerciseShapes";
import type { IExerciseMove } from "./IExerciseMove";

/** Standing with straight arms at the sides. */
const STOOD: IExerciseMove["rest"] = { pitch: 0, joints: { ...bothKnees(0), ...hanging(0) } };

/** A hinge over nearly straight knees, the arms plumb under the shoulders. */
const HINGED = { pitch: 65, joints: { ...bothKnees(15), ...hanging(65) } } as const;

/** The hips low behind the feet and the arms plumb, the hands at the shins. */
const FLOOR_START = { pitch: 60, joints: { ...bothKnees(75), ...hanging(60) } } as const;

/** A row's trunk, held through the set. */
const ROW_PITCH = 60;

/** Elbows folded as far as the arm lets the hand come to the shoulder. */
const FOLDED = rangeShare(0.93);

/** A bar on the front of the shoulders, the elbows ahead of it. */
const RACKED = bothArms({ flexion: 75, abduction: 10 }, FOLDED);

/** The top of a pull from the floor: straight legs, long arms, the shoulders up. */
const EXTENDED = {
  pitch: -3,
  joints: {
    ...bothKnees(0), ...hanging(0, 10),
    leftShoulder: { abduction: rangeShare(0.8) }, rightShoulder: { abduction: rangeShare(0.8) },
  },
} as const;

/** The bar carried on upward: the elbows high and out over the hands. */
const HIGH_PULL = {
  pitch: 0,
  joints: { ...bothKnees(15), ...bothArms({ flexion: 20, abduction: 80, twist: rangeShare(-0.7) }, 110) },
} as const;

/**
 * The two positions of every standing row, as the exercise is taught.
 *
 * Degrees that make the exercise what it is are levels and right angles, such as an arm
 * raised to the horizontal. The depth of a squat is the parallel one, whose knees fold
 * past a right angle by the forward lean of the shank. The other degrees are authored
 * choices of form, not measurements of a person.
 */
export const WORKOUT_MOVES = {
  /** On a straight leg, the other straight behind and the back arched against its rise. */
  arabesque: {
    rest: "entered",
    effort: {
      pitch: 40,
      joints: {
        spine: { flexion: rangeShare(-0.6) }, chest: { flexion: rangeShare(-0.6) },
        leftLowerLeg: { flexion: 0 },
        rightUpperLeg: { flexion: rangeShare(-1) }, rightLowerLeg: { flexion: 0 },
        rightFoot: { flexion: rangeShare(-0.9) },
        leftUpperArm: { flexion: 90 }, leftLowerArm: { flexion: 0 },
        rightUpperArm: { abduction: 90 }, rightLowerArm: { flexion: 0 },
      },
    },
    lifts: "lands",
  },
  backSquat: {
    rest: { pitch: 0, joints: bothKnees(0) },
    effort: { pitch: 40, joints: bothKnees(125) },
    hands: { rest: ON_YOKE, effort: ON_YOKE },
  },
  /** The elbows pass the back while the trunk keeps its hinge. */
  bentOverRow: {
    rest: { pitch: ROW_PITCH, joints: { ...bothKnees(20), ...hanging(ROW_PITCH) } },
    effort: { pitch: ROW_PITCH, joints: { ...bothKnees(20), ...bothArms({ flexion: -20, abduction: 15 }, 80) } },
  },
  calfRaise: {
    rest: "entered",
    effort: {
      pitch: 0,
      joints: {
        ...bothKnees(0),
        leftFoot: { flexion: rangeShare(-0.75) }, rightFoot: { flexion: rangeShare(-0.75) },
      },
    },
    bears: "ball",
  },
  /** The arms drawn back and apart, the breastbone lifted. */
  chestStretch: {
    rest: "entered",
    effort: {
      pitch: 0,
      joints: {
        chest: { flexion: rangeShare(-0.6) },
        ...bothArms({ flexion: rangeShare(-0.7), abduction: 40, twist: rangeShare(0.5) }, 10),
      },
    },
  },
  /** The breast takes a dropping ball: leant back over bent knees, the arms wide. */
  chestTrap: {
    rest: "entered",
    effort: {
      pitch: -15,
      joints: { ...bothKnees(35), chest: { flexion: rangeShare(-0.5) }, ...bothArms({ flexion: 10, abduction: 60 }, 50) },
    },
  },
  closedHold: { rest: "entered", effort: { pitch: 0, joints: {} }, hands: { effort: CLOSED_HOLD } },
  curl: {
    rest: STOOD,
    effort: { pitch: 0, joints: { ...bothKnees(0), ...bothArms({ flexion: 5, abduction: 5 }, FOLDED) } },
  },
  deadlift: { rest: STOOD, effort: FLOOR_START },
  frontRaise: {
    rest: STOOD,
    effort: { pitch: 0, joints: { ...bothKnees(0), ...bothArms({ flexion: 90, abduction: 0 }, 5) } },
  },
  frontSquat: {
    rest: { pitch: 0, joints: bothKnees(0) },
    effort: { pitch: 20, joints: bothKnees(125) },
    hands: { rest: ON_COLLAR, effort: ON_COLLAR },
  },
  gobletSquat: {
    rest: { pitch: 0, joints: bothKnees(0) },
    effort: { pitch: 25, joints: bothKnees(125) },
    hands: { rest: AT_CHEST, effort: AT_CHEST },
  },
  goodMorning: {
    rest: { pitch: 0, joints: bothKnees(0) },
    effort: { pitch: 65, joints: bothKnees(15) },
    hands: { rest: ON_YOKE, effort: ON_YOKE },
  },
  /** From a hinge with the hands back between the thighs to a tall stand with level arms. */
  kettlebellSwing: {
    rest: { pitch: 50, joints: { ...bothKnees(30), ...bothArms({ flexion: 25, abduction: 0 }, 0) } },
    effort: { pitch: 0, joints: { ...bothKnees(0), ...bothArms({ flexion: 90, abduction: 0 }, 5) } },
  },
  lateralRaise: {
    rest: STOOD,
    effort: { pitch: 0, joints: { ...bothKnees(0), ...bothArms({ flexion: 0, abduction: 90 }, 10) } },
  },
  /** A straight leg swung from behind the body to ahead of it. */
  legSwings: {
    rest: {
      pitch: 0,
      joints: {
        leftLowerLeg: { flexion: 0 },
        rightUpperLeg: { flexion: rangeShare(-0.8) }, rightLowerLeg: { flexion: 5 },
      },
    },
    effort: {
      pitch: 0,
      joints: { leftLowerLeg: { flexion: 0 }, rightUpperLeg: { flexion: 60 }, rightLowerLeg: { flexion: 5 } },
    },
    lifts: "swings",
  },
  lowBlock: {
    rest: { pitch: 0, joints: {} }, effort: { pitch: 0, joints: {} },
    hands: { rest: LOW_BLOCK_GATHERED, effort: LOW_BLOCK },
  },
  overheadPress: {
    rest: { pitch: 0, joints: { ...bothKnees(0), ...RACKED } },
    effort: { pitch: 0, joints: { ...bothKnees(0), ...overhead(0) } },
  },
  /** From the floor through the full extension to the bar caught on the shoulders. */
  powerClean: {
    rest: FLOOR_START,
    effort: { pitch: 10, joints: { ...bothKnees(55), ...RACKED } },
    out: [{ at: 0.55, shape: EXTENDED }, { at: 0.75, shape: HIGH_PULL }],
    back: [{ at: 0.4, shape: { pitch: 0, joints: { ...bothKnees(10), ...hanging(0) } } }],
  },
  risingBlock: {
    rest: { pitch: 0, joints: {} }, effort: { pitch: 0, joints: {} },
    hands: { rest: RISING_BLOCK_GATHERED, effort: RISING_BLOCK },
  },
  romanianDeadlift: { rest: STOOD, effort: HINGED },
  shrug: {
    rest: STOOD,
    effort: {
      pitch: 0,
      joints: {
        ...bothKnees(0), ...hanging(0),
        leftShoulder: { abduction: rangeShare(0.9) }, rightShoulder: { abduction: rangeShare(0.9) },
      },
    },
  },
  /** From the floor in one pull to a squat under straight arms, then stood back down. */
  snatch: {
    rest: { pitch: 60, joints: { ...bothKnees(80), ...hanging(60, 35) } },
    effort: { pitch: 25, joints: { ...bothKnees(115), ...overhead(0, 30) } },
    out: [{ at: 0.5, shape: EXTENDED }, { at: 0.7, shape: HIGH_PULL }],
    back: [
      { at: 0.35, shape: { pitch: 0, joints: { ...bothKnees(0), ...overhead(0, 30) } } },
      { at: 0.65, shape: { pitch: 0, joints: { ...bothKnees(10), ...hanging(0, 35) } } },
    ],
  },
  /** The weight drops into the knees as the ribs turn one way and rises as they turn back. */
  streetRock: {
    rest: {
      pitch: 5,
      joints: { ...bothKnees(28), spine: { flexion: 5, twist: 5 }, chest: { flexion: 5, twist: 15 }, neck: { flexion: 10 } },
    },
    effort: {
      pitch: 0,
      joints: { ...bothKnees(8), spine: { twist: -5 }, chest: { twist: -15 }, neck: { flexion: -5 } },
    },
  },
  /** One thigh comes level under a dropping ball. */
  thighTrap: {
    rest: "entered",
    effort: {
      pitch: 0,
      joints: {
        leftLowerLeg: { flexion: 10 },
        rightUpperLeg: { flexion: 90 }, rightLowerLeg: { flexion: 90 },
        ...bothArms({ flexion: 0, abduction: 35 }, 30),
      },
    },
    lifts: "lands",
  },
  /** The upper arms stay up beside the head while the forearms unfold from behind it. */
  tricepsExtension: {
    rest: { pitch: 0, joints: { ...bothKnees(0), ...overhead(rangeShare(0.9)) } },
    effort: { pitch: 0, joints: { ...bothKnees(0), ...overhead(0) } },
  },
  tricepsStretch: { rest: "entered", effort: { pitch: 0, joints: {} }, hands: { effort: BEHIND_NECK } },
} as const satisfies Readonly<Record<string, IExerciseMove>>;
