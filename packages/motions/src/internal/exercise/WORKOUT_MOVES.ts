import type { IExerciseMove } from "./IExerciseMove";
import { AT_CHEST } from "./hands/AT_CHEST";
import { BEHIND_NECK } from "./hands/BEHIND_NECK";
import { CLOSED_HOLD } from "./hands/CLOSED_HOLD";
import { LOW_BLOCK } from "./hands/LOW_BLOCK";
import { LOW_BLOCK_GATHERED } from "./hands/LOW_BLOCK_GATHERED";
import { ON_COLLAR } from "./hands/ON_COLLAR";
import { ON_YOKE } from "./hands/ON_YOKE";
import { RISING_BLOCK } from "./hands/RISING_BLOCK";
import { RISING_BLOCK_GATHERED } from "./hands/RISING_BLOCK_GATHERED";
import { BAR_AT_THIGHS } from "./places/BAR_AT_THIGHS";
import { BAR_ON_SHOULDERS } from "./places/BAR_ON_SHOULDERS";
import { BAR_ON_YOKE } from "./places/BAR_ON_YOKE";
import { BAR_OVERHEAD } from "./places/BAR_OVERHEAD";
import { BAR_OVER_FEET } from "./places/BAR_OVER_FEET";
import { BEFORE_CHEST } from "./places/BEFORE_CHEST";
import { CHEST } from "./places/CHEST";
import { YOKE } from "./places/YOKE";
import { bothArms } from "./shapes/bothArms";
import { bothKnees } from "./shapes/bothKnees";
import { hanging } from "./shapes/hanging";
import { overhead } from "./shapes/overhead";
import { rangeShare } from "./shapes/rangeShare";
import { turned } from "./shapes/turned";

/** A hinge over nearly straight knees, the arms plumb under the shoulders. */
const HINGED = {
  pitch: 65,
  joints: { ...bothKnees(15), ...hanging(65) },
} as const;

/**
 * The start of a deadlift with the bar over the navicular bone: the mean trunk of 77.56
 * degrees and knee of 51.29 degrees of experienced lifters at a bar 0.224 m up (Edington
 * et al. 2018, Sports 6(3):90, table 2, close bar).
 */
const DEADLIFT_START = {
  pitch: 78,
  joints: { ...bothKnees(51), ...hanging(78) },
} as const;

/** Standing with a load at long arms before the thighs, the palms toward them. */
const HELD_LOW = {
  pitch: 0,
  joints: { ...bothKnees(0), ...hanging(0), ...turned(-0.5, 0) },
} as const;

/** Standing with the palms ahead, as a curl starts. */
const PALMS_AHEAD = {
  pitch: 0,
  joints: { ...bothKnees(0), ...hanging(0), ...turned(0.8, 0) },
} as const;

/** Straight arms turned in until the hands meet before the middle of the body. */
const TOGETHER = -16;

/** Raised arms turned in until the hands share one handle. */
const OVERHEAD_TOGETHER = -8;

/** A row's trunk, held through the set. */
const ROW_PITCH = 60;

/** Elbows folded as far as the arm lets the hand come to the shoulder. */
const FOLDED = rangeShare(0.93);

/** A bar on the front of the shoulders, the elbows ahead of it. */
const RACKED = bothArms({ flexion: 75, abduction: 10 }, FOLDED);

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
    lowers: "out",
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
    lowers: "out",
    rest: { pitch: 0, joints: bothKnees(0) },
    effort: { pitch: 40, joints: bothKnees(125) },
    hands: { rest: ON_YOKE, effort: ON_YOKE },
    weight: { frame: YOKE, rest: BAR_ON_YOKE, effort: BAR_ON_YOKE },
  },
  /** The elbows pass the back while the trunk keeps its hinge. */
  bentOverRow: {
    lowers: "back",
    rest: { pitch: ROW_PITCH, joints: { ...bothKnees(20), ...hanging(ROW_PITCH), ...turned(-0.5, 0) } },
    effort: { pitch: ROW_PITCH, joints: { ...bothKnees(20), ...bothArms({ flexion: -20, abduction: 15 }, 80), ...turned(-0.5, 80) } },
  },
  calfRaise: {
    lowers: "back",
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
    lowers: "out",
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
    lowers: "out",
    rest: "entered",
    effort: {
      pitch: -15,
      joints: { ...bothKnees(35), chest: { flexion: rangeShare(-0.5) }, ...bothArms({ flexion: 10, abduction: 60 }, 50) },
    },
  },
  closedHold: { lowers: "out", rest: "entered", effort: { pitch: 0, joints: {} }, hands: { effort: CLOSED_HOLD } },
  curl: {
    lowers: "back",
    rest: PALMS_AHEAD,
    effort: { pitch: 0, joints: { ...bothKnees(0), ...bothArms({ flexion: 5, abduction: 5 }, FOLDED), ...turned(0.8, FOLDED) } },
  },
  /** From the stand down to the floor, where the weight stands, and up again. */
  deadlift: {
    lowers: "out",
    rest: HELD_LOW, effort: DEADLIFT_START,
    weight: { rest: BAR_AT_THIGHS, effort: "floor" },
  },
  frontRaise: {
    lowers: "back",
    rest: HELD_LOW,
    effort: { pitch: 0, joints: { ...bothKnees(0), ...bothArms({ flexion: 90, abduction: 0 }, 5), ...turned(-0.8, 5) } },
  },
  frontSquat: {
    lowers: "out",
    rest: { pitch: 0, joints: bothKnees(0) },
    effort: { pitch: 20, joints: bothKnees(125) },
    hands: { rest: ON_COLLAR, effort: ON_COLLAR },
    weight: { rest: BAR_ON_SHOULDERS, effort: BAR_ON_SHOULDERS },
  },
  gobletSquat: {
    lowers: "out",
    rest: { pitch: 0, joints: bothKnees(0) },
    effort: { pitch: 25, joints: bothKnees(125) },
    hands: { rest: AT_CHEST, effort: AT_CHEST },
    weight: { frame: CHEST, rest: BEFORE_CHEST, effort: BEFORE_CHEST },
  },
  goodMorning: {
    lowers: "out",
    rest: { pitch: 0, joints: bothKnees(0) },
    effort: { pitch: 65, joints: bothKnees(15) },
    hands: { rest: ON_YOKE, effort: ON_YOKE },
    weight: { frame: YOKE, rest: BAR_ON_YOKE, effort: BAR_ON_YOKE },
  },
  /** From a hinge with the hands back between the thighs to a tall stand with level arms. */
  kettlebellSwing: {
    lowers: "back",
    rest: { pitch: 50, joints: { ...bothKnees(30), ...bothArms({ flexion: 25, abduction: TOGETHER }, 0), ...turned(-0.6, 0) } },
    effort: { pitch: 0, joints: { ...bothKnees(0), ...bothArms({ flexion: 90, abduction: TOGETHER }, 5), ...turned(-0.8, 5) } },
  },
  lateralRaise: {
    lowers: "back",
    rest: HELD_LOW,
    effort: { pitch: 0, joints: { ...bothKnees(0), ...bothArms({ flexion: 0, abduction: 90 }, 10) } },
  },
  /** A straight leg swung from behind the body to ahead of it. */
  legSwings: {
    lowers: "out",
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
    lowers: "out",
    rest: { pitch: 0, joints: {} }, effort: { pitch: 0, joints: {} },
    hands: { rest: LOW_BLOCK_GATHERED, effort: LOW_BLOCK },
  },
  overheadPress: {
    lowers: "back",
    rest: { pitch: 0, joints: { ...bothKnees(0), ...RACKED } },
    effort: { pitch: 0, joints: { ...bothKnees(0), ...overhead(0) } },
    weight: { rest: BAR_ON_SHOULDERS, effort: BAR_OVERHEAD },
  },
  risingBlock: {
    lowers: "out",
    rest: { pitch: 0, joints: {} }, effort: { pitch: 0, joints: {} },
    hands: { rest: RISING_BLOCK_GATHERED, effort: RISING_BLOCK },
  },
  romanianDeadlift: {
    lowers: "out",
    rest: HELD_LOW, effort: HINGED,
    weight: { rest: BAR_AT_THIGHS, effort: BAR_OVER_FEET },
  },
  shrug: {
    lowers: "back",
    rest: HELD_LOW,
    effort: {
      pitch: 0,
      joints: {
        ...bothKnees(0), ...hanging(0),
        leftShoulder: { abduction: rangeShare(0.9) }, rightShoulder: { abduction: rangeShare(0.9) },
      },
    },
  },
  /** The weight drops into the knees as the ribs turn one way and rises as they turn back. */
  streetRock: {
    lowers: "out",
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
    lowers: "out",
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
    lowers: "back",
    rest: { pitch: 0, joints: { ...bothKnees(0), ...overhead(rangeShare(0.9), OVERHEAD_TOGETHER) } },
    effort: { pitch: 0, joints: { ...bothKnees(0), ...overhead(0, OVERHEAD_TOGETHER) } },
  },
  tricepsStretch: { lowers: "out", rest: "entered", effort: { pitch: 0, joints: {} }, hands: { effort: BEHIND_NECK } },
} as const satisfies Readonly<Record<string, IExerciseMove>>;
