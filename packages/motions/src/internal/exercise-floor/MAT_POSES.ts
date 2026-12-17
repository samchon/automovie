import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFitGoals,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanSupportShape,
} from "@automovie/interface";

import { GET_UP_POSES } from "../floor-support/recovery/GET_UP_POSES";
import { LIE_DOWN_POSES } from "../floor-support/recovery/LIE_DOWN_POSES";
import { HumanHandShape } from "../hand-kinematics/presets/HumanHandShape";
import type { IMatPose } from "./IMatPose";

type Angles = IAutoMovieMotionHumanLieDown.IPose["joints"];
type Joints = IAutoMovieMotionHumanPose.IBodyShape["joints"];

/** Both hands laid flat for bearing. */
const FLAT: Angles = {
  ...HumanHandShape("left", "flat"),
  ...HumanHandShape("right", "flat"),
};

/** Neutral flat-foot toes for floor transfers. */
const LEVEL_BASE: Angles = {
  leftToes: [0, 0, 0],
  rightToes: [0, 0, 0],
};

/** Both wrists straight below their shoulders. */
const PLUMB: readonly IAutoMovieMotionHumanSupportShape[] = [
  { type: "plumb", side: "left" },
  { type: "plumb", side: "right" },
];

/** The body in one line from the feet to the shoulders. */
const STRAIGHT: IAutoMovieMotionHumanSupportShape = { type: "straight" };

/** A push-up's lowest key: both elbows at a right angle. */
const ELBOWS: readonly IAutoMovieMotionHumanFitGoals.IAngle[] = (
  ["left", "right"] as const
).map(
  (side: AutoMovieHumanSide): IAutoMovieMotionHumanFitGoals.IAngle => ({
    points: [
      [{ bone: `${side}UpperArm` }],
      [{ bone: `${side}LowerArm` }],
      [{ bone: `${side}Hand` }],
    ],
    degrees: { type: "exact", value: 90 },
  }),
);

/** Both knees straight. */
const STRAIGHT_LEGS: Angles = {
  leftLowerLeg: [0, 0, 0],
  rightLowerLeg: [0, 0, 0],
};

/** Both elbows straight. */
const STRAIGHT_ARMS: Angles = {
  leftLowerArm: [0, 0, 0],
  rightLowerArm: [0, 0, 0],
};

/** The upper arms flared out by `abduction`, the hands laid flat. */
function flared(abduction: number): Joints {
  return {
    ...FLAT,
    leftUpperArm: { abduction },
    rightUpperArm: { abduction },
  };
}

/** A body's joints by the bones a test names. */
function keep(joints: Angles, pick: (bone: string) => boolean): Angles {
  return Object.fromEntries(
    Object.entries(joints).filter(([bone]: [string, unknown]): boolean =>
      pick(bone),
    ),
  ) as Angles;
}

/** The deep squat's own joints, the arms left to the palms' contacts. */
const SQUAT: Angles = keep(
  GET_UP_POSES.squat.joints,
  (bone: string): boolean => !bone.endsWith("Arm"),
);

/** Lying on the back, knees bent and soles flat, arms by the sides. */
const HOOK: IAutoMovieMotionHumanLieDown.IPose = {
  pitch: -90,
  roll: 0,
  joints: {
    leftUpperLeg: [45, 5, 0],
    rightUpperLeg: [45, 5, 0],
    leftLowerLeg: [90, 0, 0],
    rightLowerLeg: [90, 0, 0],
    leftUpperArm: [0, 10, 0],
    rightUpperArm: [0, 10, 0],
    leftLowerArm: [10, 0, 0],
    rightLowerArm: [10, 0, 0],
  },
};

/** Sitting on the floor leaning back, knees bent, hands clasped before the chest. */
const V_SIT: IAutoMovieMotionHumanLieDown.IPose = {
  pitch: -40,
  roll: 0,
  joints: {
    leftUpperLeg: [80, 5, 0],
    rightUpperLeg: [80, 5, 0],
    leftLowerLeg: [90, 0, 0],
    rightLowerLeg: [90, 0, 0],
    leftUpperArm: [50, 0, 0],
    rightUpperArm: [50, 0, 0],
    leftLowerArm: [70, 0, 0],
    rightLowerArm: [70, 0, 0],
  },
};

/** On hands and knees, the back level. */
const QUADRUPED: IAutoMovieMotionHumanLieDown.IPose = {
  ...LIE_DOWN_POSES.quadruped,
  joints: { ...LIE_DOWN_POSES.quadruped.joints, ...FLAT },
};

/** The bicycle crunch's key: the trunk curled and turned toward the knee drawn in. */
function bicycle(knee: AutoMovieHumanSide): IAutoMovieMotionHumanLieDown.IPose {
  const other: AutoMovieHumanSide = knee === "left" ? "right" : "left";
  const turn: number = knee === "left" ? -15 : 15;
  return {
    pitch: -90,
    roll: 0,
    joints: {
      spine: [25, 0, turn],
      chest: [20, 0, turn],
      neck: [25, 0, 0],
      [`${knee}UpperLeg`]: [100, 0, 0],
      [`${knee}LowerLeg`]: [100, 0, 0],
      [`${other}UpperLeg`]: [35, 0, 0],
      [`${other}LowerLeg`]: [10, 0, 0],
      leftUpperArm: [140, 60, 0],
      rightUpperArm: [140, 60, 0],
      leftLowerArm: [130, 0, 0],
      rightLowerArm: [130, 0, 0],
    },
  };
}

/** The bird dog's key: one arm reached ahead and the other side's leg back. */
function birdDog(arm: AutoMovieHumanSide): IAutoMovieMotionHumanLieDown.IPose {
  const leg: AutoMovieHumanSide = arm === "left" ? "right" : "left";
  return {
    ...QUADRUPED,
    joints: {
      ...QUADRUPED.joints,
      [`${arm}UpperArm`]: [170, 5, 0],
      [`${arm}LowerArm`]: [0, 0, 0],
      [`${leg}UpperLeg`]: [0, 0, 0],
      [`${leg}LowerLeg`]: [0, 0, 0],
    },
  };
}

/**
 * Halfway between the crouch and the plank: the plank's trunk, arms and the
 * leg already back, so that foot lands where the plank holds it, and the
 * other leg still tucked as the crouch holds it.
 */
function halfPlank(back: AutoMovieHumanSide): IMatPose {
  const tucked: AutoMovieHumanSide = back === "left" ? "right" : "left";
  return {
    shape: [{ type: "straight", side: back }, ...PLUMB],
    prefer: {
      joints: {
        ...FLAT,
        ...keep(SQUAT, (bone: string): boolean => bone.startsWith(tucked)),
      },
    },
  };
}

/** The mountain climber's key: one knee driven toward the chest in the plank. */
function climber(knee: AutoMovieHumanSide): IMatPose {
  const other: AutoMovieHumanSide = knee === "left" ? "right" : "left";
  return {
    shape: [{ type: "straight", side: other }, ...PLUMB],
    prefer: {
      joints: {
        ...FLAT,
        [`${knee}UpperLeg`]: [100, 0, 0],
        [`${knee}LowerLeg`]: [110, 0, 0],
      },
    },
  };
}

/**
 * The straight-arm side plank on the `side` hand: the body in one line, the
 * bearing arm plumb under its shoulder, the other hand free.
 */
function sidePlank(side: AutoMovieHumanSide): IMatPose {
  return {
    shape: [STRAIGHT, { type: "plumb", side }],
    prefer: { joints: FLAT },
  };
}

/**
 * The floor postures of the mat exercises that no outcome states (provisional
 * angles, after the exercise figures of ACSM's Guidelines for Exercise
 * Testing and Prescription, 11th ed.).
 *
 * - `hook`, lying on the back with the knees bent and the soles flat;
 *   `curled`, a crunch's top, the shoulders curled off the floor; `sitUp`,
 *   a sit-up's top, the trunk up toward the knees; `long`, lying on the back
 *   with the legs straight; `legsUp`, the legs raised square to the floor;
 *   `bridged`, the hips lifted off the floor in line with the thighs.
 * - `vSit` and `twistLeft`/`twistRight`, a Russian twist's seat and its
 *   turns; `bicycleLeft`/`bicycleRight`, a bicycle crunch's keys by the knee
 *   drawn in.
 * - `quadruped`, on hands and knees; `birdDogLeft`/`birdDogRight`, the bird
 *   dog by the arm reached ahead.
 * - `seated`, sitting on the floor propped on the hands; `stood`, standing.
 */
export const MAT_POSES = {
  seated: {
    ...LIE_DOWN_POSES.sit,
    joints: { ...LEVEL_BASE, ...LIE_DOWN_POSES.sit.joints, ...FLAT },
  },
  hook: HOOK,
  curled: {
    ...HOOK,
    joints: {
      ...HOOK.joints,
      spine: [25, 0, 0],
      chest: [20, 0, 0],
      neck: [25, 0, 0],
      leftUpperArm: [45, 10, 0],
      rightUpperArm: [45, 10, 0],
      leftLowerArm: [5, 0, 0],
      rightLowerArm: [5, 0, 0],
    },
  },
  sitUp: {
    pitch: -20,
    roll: 0,
    joints: {
      ...HOOK.joints,
      // Bring the trunk upright over the pelvis, still tilted back on the mat.
      spine: [20, 0, 0],
      leftUpperLeg: [115, 5, 0],
      rightUpperLeg: [115, 5, 0],
      leftUpperArm: [60, 10, 0],
      rightUpperArm: [60, 10, 0],
      leftLowerArm: [5, 0, 0],
      rightLowerArm: [5, 0, 0],
    },
  },
  long: LIE_DOWN_POSES.supine,
  legsUp: {
    ...LIE_DOWN_POSES.supine,
    joints: {
      ...LIE_DOWN_POSES.supine.joints,
      leftUpperLeg: [90, 5, 0],
      rightUpperLeg: [90, 5, 0],
      leftLowerLeg: [5, 0, 0],
      rightLowerLeg: [5, 0, 0],
    },
  },
  bridged: {
    ...HOOK,
    // Rise from the shoulders toward the knees, 20 degrees past supine.
    pitch: -110,
    joints: {
      ...HOOK.joints,
      leftUpperLeg: [0, 5, 0],
      rightUpperLeg: [0, 5, 0],
    },
  },
  vSit: V_SIT,
  twistLeft: {
    ...V_SIT,
    joints: { ...V_SIT.joints, spine: [0, 0, 25], chest: [0, 0, 20] },
  },
  twistRight: {
    ...V_SIT,
    joints: { ...V_SIT.joints, spine: [0, 0, -25], chest: [0, 0, -20] },
  },
  bicycleLeft: bicycle("left"),
  bicycleRight: bicycle("right"),
  quadruped: QUADRUPED,
  birdDogLeft: birdDog("left"),
  birdDogRight: birdDog("right"),
  stood: {
    ...GET_UP_POSES.stood,
    joints: { ...LEVEL_BASE, ...GET_UP_POSES.stood.joints },
  },
} satisfies Readonly<Record<string, IAutoMovieMotionHumanLieDown.IPose>>;

/**
 * The floor postures of the mat exercises that their outcomes state, so the
 * trunk's tilt and the arms' flexion follow from the contacts, the surface
 * and the performer's body.
 *
 * - `plank`, the straight-arm front support: the body in one line from the
 *   feet to the shoulders over wrists plumb below them, on the floor or on a
 *   raised surface; `bottom`, the push-up's lowered key with the elbows at a
 *   right angle; `widePlank`/`wideBottom`, the same with the hands set wide,
 *   the upper arms abducted 25° and lowered with the elbows flared to 55°
 *   (after the wide base of Cogley et al. 2005, J Strength Cond Res
 *   19(3):628).
 * - `pike`/`pikeBottom`, the hips flexed to a right angle with straight
 *   limbs, the head lowered toward the floor between the hands (the trunk
 *   points 45° below the horizontal at the top).
 * - `lean`, standing bent onto the palms on a surface near hip height;
 *   `sidePlankLeft`/`sidePlankRight`, the straight-arm side plank by the
 *   bearing hand.
 * - `crouch`, the get-up route's deep squat with the palms flat on the floor
 *   ahead; `crouchBack`, the same with the palms reaching the floor behind;
 *   `halfPlankLeft`/`halfPlankRight`, the step between the crouch and the
 *   plank by the leg already back; `climbLeft`/`climbRight`, a mountain
 *   climber's keys by the knee driven in.
 */
export const MAT_OUTCOMES = {
  plank: { shape: [STRAIGHT, ...PLUMB], prefer: { joints: FLAT } },
  bottom: { shape: [STRAIGHT], angles: ELBOWS, prefer: { joints: FLAT } },
  widePlank: { shape: [STRAIGHT], prefer: { joints: flared(25) } },
  wideBottom: {
    shape: [STRAIGHT],
    angles: ELBOWS,
    prefer: { joints: flared(55) },
  },
  pike: {
    shape: [{ type: "trunk", elevation: -45 }],
    prefer: { joints: { ...FLAT, ...STRAIGHT_ARMS, ...STRAIGHT_LEGS } },
  },
  pikeBottom: {
    angles: ELBOWS,
    prefer: { joints: { ...FLAT, ...STRAIGHT_LEGS } },
  },
  lean: {
    prefer: {
      joints: {
        ...LEVEL_BASE,
        ...FLAT,
        ...STRAIGHT_ARMS,
      },
    },
  },
  sidePlankLeft: sidePlank("left"),
  sidePlankRight: sidePlank("right"),
  crouch: {
    prefer: {
      joints: { ...LEVEL_BASE, ...GET_UP_POSES.squat.joints, ...FLAT },
    },
  },
  // The palms behind the feet: no declaration places them, so the arms reach
  // back as authored (provisional).
  crouchBack: {
    prefer: {
      joints: {
        ...LEVEL_BASE,
        ...SQUAT,
        ...FLAT,
        leftUpperArm: [-40, 10, 0],
        rightUpperArm: [-40, 10, 0],
        ...STRAIGHT_ARMS,
      },
    },
  },
  halfPlankLeft: halfPlank("left"),
  halfPlankRight: halfPlank("right"),
  climbLeft: climber("left"),
  climbRight: climber("right"),
} satisfies Readonly<Record<string, IMatPose>>;
