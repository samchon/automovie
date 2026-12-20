import { AutoMovieArchetypeSled } from "@automovie/archetypes";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetOffset,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanPose,
} from "@automovie/interface";
import type {
  AutoMovieMotionHumanCarrying,
  AutoMovieMotionHumanExpression,
  AutoMovieMotionHumanMat,
  AutoMovieMotionHumanWorkout,
} from "@automovie/motions";

import { galleryGestureStroke } from "../../motions/package/galleryGestureStroke";
import type { IScene } from "../structures/IScene";
import { FIST_PUMP } from "./FIST_PUMP";
import { SceneBuild } from "./SceneBuild";
import { TAKE_OFF } from "./TAKE_OFF";

const { act, at, object, person, scene, seat, to }: typeof SceneBuild = SceneBuild;

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;
const WORKOUT_TEMPO = {
  eccentricDuration: 1.0,
  bottomPauseDuration: 0.2,
  concentricDuration: 0.9,
} as const;
const FAST_TEMPO = {
  eccentricDuration: 0.5,
  bottomPauseDuration: 0,
  concentricDuration: 0.5,
} as const;

const CURL_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  joints: { leftLowerArm: { flexion: 120 }, rightLowerArm: { flexion: 120 } },
};
const TRICEPS_EXT_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  joints: {
    leftUpperArm: { flexion: 165 },
    rightUpperArm: { flexion: 165 },
    leftLowerArm: { flexion: 110 },
    rightLowerArm: { flexion: 110 },
  },
};
const LATERAL_RAISE_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  joints: { leftUpperArm: { abduction: 90 }, rightUpperArm: { abduction: 90 } },
};
const FRONT_RAISE_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  joints: { leftUpperArm: { flexion: 90 }, rightUpperArm: { flexion: 90 } },
};
const SHRUG_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  joints: { leftShoulder: { abduction: 15 }, rightShoulder: { abduction: 15 } },
};
const ROW_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: 35,
  joints: {
    leftUpperArm: { flexion: -20 },
    rightUpperArm: { flexion: -20 },
    leftLowerArm: { flexion: 90 },
    rightLowerArm: { flexion: 90 },
  },
};
const SQUAT_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: 12,
  joints: {
    leftUpperLeg: { flexion: 95 },
    rightUpperLeg: { flexion: 95 },
    leftLowerLeg: { flexion: 105 },
    rightLowerLeg: { flexion: 105 },
  },
};
const HINGE_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: 45,
  joints: {
    leftUpperLeg: { flexion: 50 },
    rightUpperLeg: { flexion: 50 },
    leftLowerLeg: { flexion: 20 },
    rightLowerLeg: { flexion: 20 },
  },
};
const CLEAN_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: 15,
  joints: {
    leftUpperArm: { flexion: 80 },
    rightUpperArm: { flexion: 80 },
    leftLowerArm: { flexion: 115 },
    rightLowerArm: { flexion: 115 },
    leftUpperLeg: { flexion: 60 },
    rightUpperLeg: { flexion: 60 },
    leftLowerLeg: { flexion: 65 },
    rightLowerLeg: { flexion: 65 },
  },
};
const SNATCH_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: 10,
  joints: {
    leftUpperArm: { flexion: 170, abduction: 25 },
    rightUpperArm: { flexion: 170, abduction: 25 },
    leftUpperLeg: { flexion: 65 },
    rightUpperLeg: { flexion: 65 },
    leftLowerLeg: { flexion: 70 },
    rightLowerLeg: { flexion: 70 },
  },
};
const PRESS_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  joints: {
    leftUpperArm: { flexion: 170 },
    rightUpperArm: { flexion: 170 },
    leftLowerArm: { flexion: 5 },
    rightLowerArm: { flexion: 5 },
  },
};
const CALF_RAISE_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  joints: { leftFoot: { flexion: -30 }, rightFoot: { flexion: -30 } },
};
const CHEST_STRETCH_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  joints: {
    leftUpperArm: { flexion: -30, abduction: 45 },
    rightUpperArm: { flexion: -30, abduction: 45 },
    leftLowerArm: { flexion: 20 },
    rightLowerArm: { flexion: 20 },
  },
};

function standingWorkout(
  kind: AutoMovieMotionHumanWorkout.Standing,
  count: number,
  effort: IAutoMovieMotionHumanPose.IBodyShape,
  options: {
    side?: AutoMovieHumanSide;
    pause?: number;
    tempo?: AutoMovieMotionHumanWorkout.IRepetition["tempo"];
  } = {},
): SceneBuild.Action {
  return act("workout", {
    kind,
    count,
    tempo: options.tempo ?? WORKOUT_TEMPO,
    pause: options.pause ?? 0.2,
    effort,
    rest: "entered",
    ...(options.side === undefined ? {} : { side: options.side }),
  });
}

const SHOULDER_ORBIT: AutoMovieMotionHumanExpression.IOrbit = {
  enter: { duration: 0.3, angles: { leftShoulder: [0, 12, 0], rightShoulder: [0, 12, 0] } },
  peak: { duration: 0.3, angles: { leftShoulder: [0, 0, 12], rightShoulder: [0, 0, 12] } },
  leave: { duration: 0.4, peak: 0.2, angles: { leftShoulder: [0, -6, 0], rightShoulder: [0, -6, 0] } },
};

const NECK_ORBIT: AutoMovieMotionHumanExpression.IOrbit = {
  enter: { duration: 0.3, angles: { neck: [15, 0, 0] } },
  peak: { duration: 0.3, angles: { neck: [0, 15, 0] } },
  leave: { duration: 0.4, peak: 0.2, angles: { neck: [-10, 0, 0] } },
};

function shoulderRoll(count: number = 1): SceneBuild.Action {
  const rest: AutoMovieMotionHumanExpression.IOrbit[] = [];
  for (let i = 1; i < count; i++) rest.push(SHOULDER_ORBIT);
  return act("selfAction", {
    kind: "shoulderRoll",
    approach: 0.35,
    settle: 0.15,
    recover: 0.35,
    orbits: [SHOULDER_ORBIT, ...rest],
  });
}

function neckRoll(count: number = 1): SceneBuild.Action {
  const rest: AutoMovieMotionHumanExpression.IOrbit[] = [];
  for (let i = 1; i < count; i++) rest.push(NECK_ORBIT);
  return act("selfAction", {
    kind: "neckRoll",
    approach: 0.35,
    settle: 0.15,
    recover: 0.35,
    orbits: [NECK_ORBIT, ...rest],
  });
}

function highKneesDrill(count: number, legSeconds: number): SceneBuild.Action {
  return act("drillDrill", {
    kind: "kneeRaise",
    side: "right",
    count,
    enter: 0.2,
    reach: legSeconds,
    hold: 0,
    return: legSeconds,
    release: 0.2,
    effort: {
      joints: {
        rightUpperLeg: { flexion: 90 },
        rightLowerLeg: { flexion: 90 },
      },
    },
  });
}

function quadStretch(hold: number): SceneBuild.Action {
  return act("drillDrill", {
    kind: "quadStretch",
    side: "right",
    count: 1,
    enter: 0.3,
    reach: 1.2,
    hold,
    return: 1.2,
    release: 0.3,
    effort: {
      joints: {
        rightUpperLeg: { flexion: -5 },
        rightLowerLeg: { flexion: 135 },
        rightFoot: { flexion: -30 },
        rightUpperArm: { flexion: -30, abduction: 10 },
        rightLowerArm: { flexion: 30 },
      },
    },
  });
}

const PUSH_UP_BASE = {
  lead: "right" as const,
  palms: 0.5,
  stepBack: 0.5,
  plank: 0.4,
  footLift: 0.08,
  lower: 0.7,
  press: 0.7,
  elbow: 90,
  exit: { stepIn: 0.4, crouch: 0.4, stand: 0.5 } satisfies AutoMovieMotionHumanMat.IExit,
};

const HOOK_REST: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: -90,
  joints: {
    leftUpperLeg: { flexion: 55 },
    rightUpperLeg: { flexion: 55 },
    leftLowerLeg: { flexion: 110 },
    rightLowerLeg: { flexion: 110 },
  },
};
const SIT_UP_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: -20,
  joints: {
    ...HOOK_REST.joints,
    spine: { flexion: 20 },
    leftUpperLeg: { flexion: 115 },
    rightUpperLeg: { flexion: 115 },
    leftUpperArm: { flexion: 60 },
    rightUpperArm: { flexion: 60 },
  },
};
const SUPINE_REST: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: -90,
  joints: {},
};
const LEG_RAISE_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: -90,
  joints: {
    leftUpperLeg: { flexion: 90 },
    rightUpperLeg: { flexion: 90 },
    leftLowerLeg: { flexion: 0 },
    rightLowerLeg: { flexion: 0 },
  },
};
const BICYCLE_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: -75,
  joints: {
    spine: { flexion: 20, twist: 25 },
    chest: { flexion: 15, twist: 20 },
    leftUpperLeg: { flexion: 95 },
    leftLowerLeg: { flexion: 95 },
    rightUpperLeg: { flexion: 20 },
    rightLowerLeg: { flexion: 10 },
  },
};
const V_SIT_REST: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: -40,
  joints: {
    leftUpperLeg: { flexion: 75 },
    rightUpperLeg: { flexion: 75 },
    leftLowerLeg: { flexion: 90 },
    rightLowerLeg: { flexion: 90 },
  },
};
const TWIST_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  ...V_SIT_REST,
  joints: {
    ...V_SIT_REST.joints,
    spine: { twist: -25 },
    chest: { twist: -20 },
  },
};

const FARMER_CARRY: AutoMovieMotionHumanCarrying.IHang = {
  loads: [
    { prop: "bellL", side: "left", pose: { position: { x: 0.28, y: 0.72, z: 0 }, rotation: IDENTITY } },
    { prop: "bellR", side: "right", pose: { position: { x: -0.28, y: 0.72, z: 0 }, rotation: IDENTITY } },
  ],
  seconds: 0.4,
  hold: 2.6,
};

const SLED_STEPS = {
  lead: "right" as const,
  length: 0.35,
  period: 0.65,
  swing: 0.65,
  lift: 0.05,
};

function danceStepTarget(
  side: AutoMovieHumanSide,
  dx: number,
  dz: number,
): IAutoMovieMotionFrameTarget {
  return {
    type: "proportional",
    of: { type: "site", site: side === "left" ? "soleLeft" : "soleRight" },
    axes: "heading",
    x: { metres: dx },
    z: { metres: dz },
  };
}

function danceSteps(
  pattern: readonly (readonly [AutoMovieHumanSide, number, number])[],
  count: number,
): readonly [
  AutoMovieMotionHumanWorkout.IStep,
  ...AutoMovieMotionHumanWorkout.IStep[],
] {
  const build = (index: number): AutoMovieMotionHumanWorkout.IStep => {
    const [side, dx, dz] = pattern[index % pattern.length]!;
    return {
      leave: `leave${index + 1}`,
      time: `beat${index + 1}`,
      side,
      target: danceStepTarget(side, dx, dz),
    };
  };
  const first = build(0);
  const rest: AutoMovieMotionHumanWorkout.IStep[] = [];
  for (let i = 1; i < count; i++) rest.push(build(i));
  return [first, ...rest];
}

const STEP_TOUCH_RIGHT = [
  ["right", -0.25, 0],
  ["left", -0.25, 0],
  ["left", 0, 0],
  ["right", 0, 0],
] as const;

const STEP_TOUCH_LEFT = [
  ["left", 0.25, 0],
  ["right", 0.25, 0],
  ["right", 0, 0],
  ["left", 0, 0],
] as const;

const BOX_STEP_PATTERN = [
  ["left", 0, 0.25],
  ["right", 0.15, 0.25],
  ["left", 0.15, 0.25],
  ["right", 0.15, 0],
  ["left", 0, 0],
  ["right", 0, 0],
] as const;

const ROPE_CROUCH: IAutoMovieMotionHumanExerciseKey.IKey = {
  pitch: 0,
  yaw: 0,
  roll: 0,
  lift: 0,
  joints: {
    leftUpperLeg: [30, 0, 0],
    rightUpperLeg: [30, 0, 0],
    leftLowerLeg: [60, 0, 0],
    rightLowerLeg: [60, 0, 0],
    leftFoot: [30, 0, 0],
    rightFoot: [30, 0, 0],
  },
};

const FLOOR_CROUCH: IAutoMovieMotionHumanLieDown.IPose = {
  pitch: 48, roll: 0,
  joints: {
    leftUpperLeg: [104, 4, 0], rightUpperLeg: [104, 4, 0],
    leftLowerLeg: [118, 0, 0], rightLowerLeg: [118, 0, 0],
    leftFoot: [34, 0, 0], rightFoot: [34, 0, 0],
    leftUpperArm: [67, 8, 0], rightUpperArm: [67, 8, 0],
    leftLowerArm: [8, 0, 0], rightLowerArm: [8, 0, 0],
  },
};
const FLOOR_PLANK: IAutoMovieMotionHumanLieDown.IPose = {
  pitch: 68, roll: 0,
  joints: {
    leftUpperArm: [68, 5, 0], rightUpperArm: [68, 5, 0],
    leftLowerArm: [5, 0, 0], rightLowerArm: [5, 0, 0],
    leftHand: [-90, 0, 0], rightHand: [-90, 0, 0],
    leftToes: [70, 0, 0], rightToes: [70, 0, 0],
  },
};
const FLOOR_CHEST: IAutoMovieMotionHumanLieDown.IPose = {
  ...FLOOR_PLANK,
  pitch: 82,
  joints: {
    ...FLOOR_PLANK.joints,
    leftUpperArm: [25, 30, 0], rightUpperArm: [25, 30, 0],
    leftLowerArm: [85, 0, 0], rightLowerArm: [85, 0, 0],
  },
};

/** A named floor station beneath one body part. */
function ground(x: number, z: number): IAutoMovieMotionFrameTarget {
  return { type: "surface", under: to(x, z) };
}

/** Place the burpee's floor contacts about the athlete's lane, in metres. */
export function workoutBurpee(x: number): SceneBuild.Action {
  return act("burpee", {
    count: 4,
    palms: { left: ground(x + 0.21, 0.49), right: ground(x - 0.21, 0.49) },
    toes: { left: ground(x + 0.15, -0.96), right: ground(x - 0.15, -0.96) },
    floor: ground(x, 0.26),
    footLift: 0.08,
    crouch: FLOOR_CROUCH, plank: FLOOR_PLANK, bottom: FLOOR_CHEST,
    timing: {
      enter: 0.45, stretch: 0.30, lower: 0.25, hold: 0.12, press: 0.25,
      tuck: 0.30, drive: 0.25, fly: 0.26, absorb: 0.18, return: 0.21,
    },
  });
}

/** Use the study's 1.7 Hz condition with a scene-authored flight duration. */
const CARDIO_ROPE: AutoMovieMotionHumanWorkout.IRope = {
  count: 16,
  period: 1 / 1.7,
  flight: 0.26,
  enter: 0.7,
  prop: "rope",
  rotation: "ropeTurn",
  leftGrip: "leftGrip",
  rightGrip: "rightGrip",
  crouch: ROPE_CROUCH,
};

/** A weighted workout sled's first frame, aligned with the athlete's lane. */
const WORK_SLED = { x: -1, z: -1.81, model: "Echo Dog", base: 0.1 } as const;

/**
 * Leg day's plyo box, its footprint centred on (`x`, `z`): placed with these
 * dimensions, and the box jump lands on the top at the same height, so the
 * feet meet the solid the visitor sees.
 */
const BOX: ICarryStation = {
  x: 0.8,
  z: 0.8,
  height: 0.508,
  side: 0.61,
};

/**
 * A hand's place on a pull-up bar: the bar's own site carried `along` metres
 * down the bar's length, its local +X.
 */
function grip(
  bar: string,
  along: number,
): IAutoMovieMotionFrameTargetOffset<IAutoMovieMotionFrameTargetSite & IEntityTarget> {
  return {
    type: "offset",
    of: { type: "site", entity: bar, site: "bar" },
    transform: {
      position: { x: along, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
}

/** The gym scenes of the lexicon's gym, workout and carry rows: free weights, barbell lifts, legs, push-ups, the mat, the bar, cardio, a sled and a cool-down. */
export const SCENES_WORKOUT: readonly IScene[] = [
  scene(
    {
      id: "dumbbell-corner",
      title: "Dumbbell corner",
      summary:
        "Three people work mimed dumbbells: curls and extensions, raises, shrugs and rows.",
      setting: "gym",
      roles: { ann: "member", bud: "member", cid: "member" },
      needs: [],
    },
    "dumbbell-corner",
    [
      person("ann", "f1", -1.8, 0, 0, [
        standingWorkout("curl", 2, CURL_EFFORT),
        act("fanSelf", {
          hand: "right",
          approach: 0.4,
          hold: 0.4,
          recover: 0.4,
          strokeSeconds: 1.2,
          target: {
            type: "proportional",
            of: { type: "site", site: "cheekRight" },
            axes: "heading",
            x: { metres: -0.1 },
            z: { metres: 0.12 },
          },
          to: {
            type: "proportional",
            of: { type: "site", site: "cheekRight" },
            axes: "heading",
            x: { metres: -0.14 },
            y: { metres: 0.04 },
            z: { metres: 0.16 },
          },
        }),
        standingWorkout("tricepsExtension", 2, TRICEPS_EXT_EFFORT),
      ]),
      person("bud", "m1", 0, 0, 0, [
        standingWorkout("lateralRaise", 2, LATERAL_RAISE_EFFORT),
        shoulderRoll(1),
        standingWorkout("frontRaise", 2, FRONT_RAISE_EFFORT),
      ]),
      person("cid", "m2", 1.8, 0, 0, [
        standingWorkout("shrug", 3, SHRUG_EFFORT, { tempo: FAST_TEMPO }),
        standingWorkout("bentOverRow", 2, ROW_EFFORT),
        neckRoll(1),
      ]),
    ],
  ),
  scene(
    {
      id: "barbell-platform",
      title: "Barbell platform",
      summary:
        "Four lifters run squats, hinges, a clean and a snatch, and presses.",
      setting: "gym",
      roles: { dax: "lifter", eva: "lifter", fox: "lifter", gia: "lifter" },
      needs: [],
      skill: "elite",
    },
    "barbell-platform",
    [
      person("dax", "m2", -2.4, 0, 0, [
        standingWorkout("frontSquat", 2, SQUAT_EFFORT),
        standingWorkout("gobletSquat", 2, SQUAT_EFFORT),
      ]),
      person("eva", "f1", -0.8, 0, 0, [
        standingWorkout("romanianDeadlift", 2, HINGE_EFFORT),
        standingWorkout("goodMorning", 2, HINGE_EFFORT),
      ]),
      person("fox", "m1", 0.8, 0, 0, [
        standingWorkout("powerClean", 1, CLEAN_EFFORT),
        shoulderRoll(1),
        standingWorkout("snatch", 1, SNATCH_EFFORT),
        act("gesture", galleryGestureStroke({ kind: "fistPump", count: 1, pump: FIST_PUMP })),
      ]),
      person("gia", "f2", 2.4, 0, 0, [
        standingWorkout("overheadPress", 2, PRESS_EFFORT),
        act("pickUp", { prop: "pressBar", handle: "gripLeft", hand: "left", lift: 0.08 }),
        act("benchPress", {
          count: 2,
          on: { kind: "prop", subject: "bench", point: "surface" },
          prop: "pressBar", lead: "left", supportGrip: "gripRight",
          frame: { type: "link", link: "chest" },
          chest: { position: { x: 0, y: 0, z: 0.10 }, rotation: IDENTITY },
          lockout: { position: { x: 0, y: 0.06, z: 0.44 }, rotation: IDENTITY },
          enter: 2.1, lower: 0.75, hold: 0.24, press: 0.65,
        }),
      ]),
    ],
    [
      { ...object("bench", "createBench", "flat", 2.4, -0.56, 0), fixed: true },
      // The rack's rest lies 70 mm in front of its posts, on the bar axis.
      { ...object("rack", "createRack", "squat", 2.4, 0.35, 0, 0, { rest: 0.9 }), fixed: true },
      object("pressBar", "createBarbell", "womens", 2.4, 0.28, 0, 0.9, { load: 0 }),
    ],
  ),
  scene(
    {
      id: "leg-day",
      title: "Leg day",
      summary:
        "Four people train legs: squats, a wall sit, step-ups, a box jump, hip thrusts and lunges.",
      setting: "gym",
      roles: { hap: "member", ike: "member", jem: "member", kai: "member" },
      needs: [],
    },
    "leg-day",
    [
      person("hap", "m1", -2.4, 0, 0, [
        standingWorkout("backSquat", 2, {
          pitch: 10,
          joints: {
            rightUpperLeg: { flexion: 90 },
            rightLowerLeg: { flexion: 90 },
            leftUpperLeg: { flexion: -15 },
            leftLowerLeg: { flexion: 90 },
          },
        }),
        act("workout", {
          kind: "wallSit",
          lower: 0.8,
          hold: 1.5,
          rise: 0.8,
          on: { kind: "prop", subject: "wall", point: "face" },
        }),
        quadStretch(0.5),
      ]),
      person("ike", "f2", -0.8, 0, 0, [
        standingWorkout("calfRaise", 3, CALF_RAISE_EFFORT, { tempo: FAST_TEMPO }),
        act("drillDrill", {
          kind: "squat",
          side: "right",
          count: 3,
          enter: 0.4,
          reach: 1.0,
          hold: 0.2,
          return: 0.9,
          release: 0.4,
          effort: SQUAT_EFFORT,
        }),
      ]),
      person("jem", "m2", 0.8, 0, 0, [
        standingWorkout("legSwings", 3, {
          joints: {
            rightUpperLeg: { flexion: 80 },
            rightLowerLeg: { flexion: 80 },
          },
        }, { side: "right", tempo: FAST_TEMPO, pause: 0.1 }),
        highKneesDrill(4, 0.35),
        act("stand", { hold: 0.3 }),
        // The box jump: up over the box's top and down onto it, the root
        // rising 0.1 m past the 0.508 m top, at `TAKE_OFF`'s timing.
        act("aerialJump", {
          apex: 0.6,
          push: TAKE_OFF.push,
          to: { type: "site", entity: "box", site: "surface" },
        }),
        act("land", {
          recover: TAKE_OFF.recover,
          on: { kind: "prop", subject: "box", point: "surface" },
        }),
      ]),
      person("kai", "f1", 2.4, 0, 0, [
        act("hipThrust", {
          count: 2,
          on: { kind: "prop", subject: "bench", point: "edge" },
          enter: 1.5,
          rise: 0.8,
          lower: 0.9,
          recover: 1.5,
          loweredAngle: 30,
          hold: 0.3,
        }),
        standingWorkout("backSquat", 2, {
          pitch: 10,
          joints: {
            rightUpperLeg: { flexion: 90 },
            rightLowerLeg: { flexion: 90 },
            leftUpperLeg: { flexion: -15 },
            leftLowerLeg: { flexion: 90 },
          },
        }, {
          tempo: { eccentricDuration: 1.5, bottomPauseDuration: 0, concentricDuration: 1 },
          pause: 0,
        }),
      ]),
    ],
    [
      {
        ...object("box", "createPlyoBox", "wood", BOX.x, BOX.z, 0, 0, {
          height: BOX.height,
          width: BOX.side,
          depth: BOX.side,
        }),
        fixed: true,
      },
      { ...object("bench", "createBench", "flat", 2.4, -0.6, 270), fixed: true },
      { ...object("wall", "createWall", "full", -2.4, -0.6), fixed: true },
    ],
  ),
  scene(
    {
      id: "push-up-ladder",
      title: "Body-weight circuit",
      summary:
        "Four people train with body weight: push-up variations, a plank, burpees and high knees.",
      setting: "gym",
      roles: { lia: "member", mo: "member", nat: "member", oz: "member" },
      needs: [],
    },
    "push-up-ladder",
    [
      person("lia", "f1", -2.4, 0, 0, [
        act("pushUp", { ...PUSH_UP_BASE, variant: "standard", count: 2 }),
        act("pushUp", { ...PUSH_UP_BASE, variant: "wide", spread: 60, count: 1 }),
        shoulderRoll(1),
      ]),
      person("mo", "m1", -0.8, 0, 0, [
        act("pushUp", {
          ...PUSH_UP_BASE,
          count: 2,
          variant: "incline",
          on: { kind: "prop", subject: "bench", point: "surface" },
        }),
        // A decline set steps back into the floor plank and lifts its toes
        // onto the second bench, 1 m behind where Mo stands.
        act("pushUp", {
          ...PUSH_UP_BASE,
          count: 1,
          variant: "decline",
          on: { kind: "prop", subject: "backBench", point: "surface" },
        }),
        act("stretch", {
          kind: "overheadSide",
          side: "right",
          share: 0.5,
          shoulder: 170,
          elbow: 15,
          enter: 0.6,
          hold: 0.3,
          release: 0.6,
        }),
      ]),
      person("nat", "f2", 0.8, 0, 0, [
        act("pushUp", { ...PUSH_UP_BASE, count: 1, variant: "pike" }),
        act("plank", {
          lead: "right",
          palms: 0.4,
          stepBack: 0.4,
          plank: 0.3,
          footLift: 0.08,
          hold: 2,
          exit: PUSH_UP_BASE.exit,
        }),
        neckRoll(3),
      ]),
      person("oz", "m2", 2.4, 0, 0, [
        highKneesDrill(4, 0.35),
        workoutBurpee(2.4),
        act("rest", { left: "hip", right: "hip", hold: 1.2 }),
        highKneesDrill(4, 0.35),
      ]),
    ],
    [
      object("bench", "createBench", "flat", -0.8, 1.1, 90),
      object("backBench", "createBench", "flat", -0.8, -1, 90),
    ],
  ),
  scene(
    {
      id: "mat-work",
      title: "Mat work",
      summary:
        "Three people work the floor: sit-ups, crunches and twists, a bear crawl and an inchworm.",
      setting: "gym",
      roles: { pam: "member", quin: "member", rio: "member" },
      needs: [],
    },
    "mat-work",
    [
      person("pam", "f1", -1.5, 0, 0, [
        act("sitUp", {
          count: 2,
          enter: 0.8,
          out: 0.6,
          back: 0.6,
          reset: 0.2,
          hold: 0.2,
          recover: 0.8,
          rest: HOOK_REST,
          effort: SIT_UP_EFFORT,
        }),
        act("lyingLegRaise", {
          count: 1,
          enter: 0.8,
          out: 0.6,
          back: 0.6,
          reset: 0.2,
          hold: 0.2,
          recover: 0.8,
          rest: SUPINE_REST,
          effort: LEG_RAISE_EFFORT,
        }),
      ]),
      person("quin", "m1", 0, 0, 0, [
        act("bicycleCrunch", {
          count: 4,
          enter: 0.8,
          out: 0.4,
          back: 0.4,
          reset: 0.2,
          hold: 0.2,
          recover: 0.8,
          rest: HOOK_REST,
          effort: BICYCLE_EFFORT,
        }),
        act("russianTwist", {
          count: 2,
          enter: 0.8,
          out: 0.35,
          back: 0.35,
          reset: 0.15,
          hold: 0.2,
          recover: 0.8,
          rest: V_SIT_REST,
          effort: TWIST_EFFORT,
        }),
      ]),
      person("rio", "m2", 1.5, -1, 0, [
        act("bearCrawl", { count: 2 }),
        act("inchworm", { count: 1 }),
      ]),
    ],
  ),
  scene(
    {
      id: "bar-work",
      title: "Bar work",
      summary:
        "Two people at the pull-up bars: a dead hang and chin-ups, hanging knee raises and swings.",
      setting: "gym",
      roles: { sol: "member", tai: "member" },
      needs: [],
    },
    "bar-work",
    [
      person("sol", "m1", -0.8, 0, 0, [
        // Keep the underhand spacing through the transition to chin-ups.
        act("deadHang", {
          left: grip("barS", 0.2),
          right: grip("barS", -0.2),
          approach: 0.8,
          hold: 1,
        }),
        // A chin-up is the pull-up on the underhand grip.
        act("pullUp", {
          bar: { type: "site", entity: "barS", site: "bar" },
          count: 3,
          grip: "underhand",
          out: 0.8,
          back: 0.7,
          shoulder: 135,
          elbow: 110,
          spread: 20,
          exit: { land: 0.4, release: 0.3 },
        }),
        shoulderRoll(1),
      ]),
      person("tai", "f1", 0.8, 0, 0, [
        act("hangingKneeRaise", {
          bar: { type: "site", entity: "barT", site: "bar" },
          count: 4,
          mount: { reach: 0.4, lift: 0.3 },
          out: 0.5,
          back: 0.5,
          knee: 90,
        }),
        act("barSwing", {
          count: 2,
          amplitude: 25,
          draw: 0.75,
          toward: "forward",
          blend: 0.15,
          holds: [
            { effector: { type: "hand", side: "left" }, target: grip("barT", 0.3), kind: "grip" },
            { effector: { type: "hand", side: "right" }, target: grip("barT", -0.3), kind: "grip" },
          ],
        }),
      ]),
    ],
    [
      { ...object("barS", "createPullUpBar", "gym", -0.8, 0, 0, 0, { height: 2 }), fixed: true },
      { ...object("barT", "createPullUpBar", "gym", 0.8, 0, 0, 0, { height: 2 }), fixed: true },
    ],
  ),
  scene(
    {
      id: "cardio-corner",
      title: "Cardio corner",
      summary:
        "Four people warm up: rowing and cycling, skipping rope, dance steps and strides.",
      setting: "gym",
      roles: { uli: "member", val: "member", wil: "member", xen: "member" },
      needs: [],
    },
    "cardio-corner",
    [
      person("uli", "m1", -2.4, 0, 0, [
        act("sitCarried", {
          seat: seat("erg", "seat"),
          descent: 0.5,
          forward: 0.3,
          settle: 0.4,
          hold: 0.1,
        }),
        act("rowing", {
          on: "erg", seat: "seat", feet: { left: "leftFoot", right: "rightFoot" },
          hands: { left: "leftGrip", right: "rightGrip" },
          count: 2, ready: 0.8, seatTravel: "seatTravel", handleTravel: "handleTravel",
          seatStroke: 0.30, handleStroke: 0.56, legs: 0.56, pull: 0.24, handsAway: 0.32, recover: 1.28,
        }),
        act("rise", { seatOff: 0.9, standing: 2.15, seconds: 2.5 }),
        act("walk", { to: to(-2.4, 2.38) }),
        act("sitCarried", {
          seat: seat("bike", "saddle"),
          descent: 0.5,
          forward: 0.3,
          settle: 0.4,
          hold: 0.1,
        }),
        act("cycling", {
          count: 3, ready: 0.8, period: 1,
          on: "bike", seat: "saddle", crank: "crank",
          feet: { left: "leftPedal", right: "rightPedal" }, hands: { left: "leftGrip", right: "rightGrip" },
        }),
      ]),
      person("val", "f2", -0.8, 0, 0, [
        act("jumpRope", CARDIO_ROPE),
        highKneesDrill(4, 0.35),
        act("jumpRope", CARDIO_ROPE),
      ]),
      person("wil", "f1", 0.8, 0, 0, [
        act("dance", {
          kind: "stepTouch",
          bpm: 120,
          lead: 0.4,
          lift: 0.05,
          beats: danceSteps(STEP_TOUCH_RIGHT, 4),
        }),
        act("dance", {
          kind: "boxStep",
          bpm: 120,
          lead: 0.4,
          lift: 0.05,
          beats: danceSteps(BOX_STEP_PATTERN, 12),
        }),
        act("dance", {
          kind: "stepTouch",
          bpm: 120,
          lead: 0.4,
          lift: 0.05,
          beats: danceSteps(STEP_TOUCH_LEFT, 7),
        }),
      ]),
      person("xen", "m2", 2.4, -3, 0, [
        // Strides: runs built up down the lane and back.
        act("run", { to: to(2.4, 4) }),
        standingWorkout(
          "legSwings",
          4,
          { joints: { rightLowerLeg: { flexion: 130 } } },
          { side: "right", tempo: { eccentricDuration: 0.25, bottomPauseDuration: 0, concentricDuration: 0.25 }, pause: 0 },
        ),
        act("run", { to: to(2.4, -3) }),
        act("aSkip", {
          pairs: 3, lead: "right", dip: 30, knee: [80, 85], arms: [45, -22, 90],
          timing: { drive: 0.15, push: 0.13, flight: 0.19, absorb: 0.13, return: 0.15 },
        }),
      ]),
    ],
    [
      // The seat front at the catch is 0.3192 m ahead of the rail centre.
      // Start with it a handbreadth behind Uli's standing position.
      { ...object("erg", "createRowingMachine", undefined, -2.4, -0.42), fixed: true },
      { ...object("bike", "createExerciseBike", undefined, -2.4, 2.65, 0, 0, {
        saddleHeight: 0.80, handlebarWidth: 0.48, crank: 0.165,
      }), fixed: true },
      { ...object("rope", "createJumpRope", undefined, -0.8, 0.12, 0, 0.94, {
        swing: { separation: 0.48, reach: 0.93 },
      }), fixed: true },
    ],
  ),
  scene(
    {
      id: "sled-and-carry",
      title: "Sled and carry",
      summary:
        "One athlete pushes a heavy sled up the lane; another carries a kettlebell in each hand up and back.",
      setting: "gym",
      roles: { yul: "athlete", zed: "athlete" },
      needs: [],
      view: "side",
    },
    "sled-and-carry",
    [
      // Leave room to lean into the poles with both wrists aligned.
      person("yul", "m2", -1, -2.2, 0, [
        act("pushPull", {
          prop: "sled",
          way: "push",
          // The moderate setting requests 222.5 N of horizontal effort.
          load: "moderate",
          to: to(-1, 0.2),
          left: "left",
          right: "right",
          set: 0.4,
          recover: 0.5,
          steps: SLED_STEPS,
        }, { anchor: "heavy-sled" }),
        shoulderRoll(1),
        act("walk", { to: to(-1, -2) }),
        act("rest", { left: "hip", right: "hip", hold: 1 }),
      ]),
      // A farmer's walk, as farmers-carry lays it out: the bells stand before
      // her feet, and she sets them down before her feet on her return.
      person("zed", "f1", 1, -2, 0, [
        act("pickUp", { prop: "bellL", handle: "grip", hand: "left", lift: 0.08 }),
        act("pickUp", { prop: "bellR", handle: "grip", hand: "right", lift: 0.08 }),
        act(
          "walk",
          { to: to(1, 2), stride: 0.85 },
          { over: [act("carryHang", FARMER_CARRY)] },
        ),
        act(
          "walk",
          { to: to(1, -2), stride: 0.85 },
          { over: [act("carryHang", FARMER_CARRY)] },
        ),
        act("putDown", { prop: "bellL", hand: "left", to: { x: 0.75, y: 0, z: -2.3 } }),
        act("putDown", { prop: "bellR", hand: "right", to: { x: 1.25, y: 0, z: -2.3 } }),
        shoulderRoll(1),
      ]),
    ],
    [
      object("sled", "createSled", undefined, WORK_SLED.x, WORK_SLED.z, 0, 0, { model: WORK_SLED.model, spacing: 0.45 }),
      {
        ...object("sled-load", "createKettlebell", "competition", WORK_SLED.x,
          WORK_SLED.z + AutoMovieArchetypeSled.MODELS[WORK_SLED.model].length! / 2,
          0, WORK_SLED.base, { mass: 20 }),
        mounted: { prop: "sled", point: "deck", offset: {
          position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
        } },
      },
      object("bellL", "createKettlebell", "competition", 1.25, -1.7),
      object("bellR", "createKettlebell", "competition", 0.75, -1.7),
    ],
  ),
  scene(
    {
      id: "farmers-carry",
      title: "Farmer's carry",
      summary:
        "An athlete takes a kettlebell off the floor in each hand and carries them down the lane, the arms hanging still.",
      setting: "gym",
      roles: { ari: "athlete" },
      needs: [],
      view: "side",
    },
    "farmers-carry",
    [
      person("ari", "f1", 0, -2, 0, [
        act("pickUp", { prop: "bellL", handle: "grip", hand: "left", lift: 0.08 }),
        act("pickUp", { prop: "bellR", handle: "grip", hand: "right", lift: 0.08 }),
        act(
          "walk",
          { to: to(0, 2), stride: 0.85 },
          {
            over: [act("carryHang", FARMER_CARRY)],
          },
        ),
      ]),
    ],
    [
      object("bellL", "createKettlebell", "competition", 0.25, -1.7),
      object("bellR", "createKettlebell", "competition", -0.25, -1.7),
    ],
  ),
  scene(
    {
      id: "cool-down",
      title: "Cool-down",
      summary:
        "Four people cool down with yoga poses, a sun salutation and seated and standing stretches.",
      setting: "gym",
      roles: { ama: "member", bex: "member", cas: "member", dov: "member" },
      needs: [],
    },
    "cool-down",
    [
      person("ama", "f1", -3.6, 0, 0, [
        act("crouch", {
          depth: { type: "knee", degrees: 70 },
          pitch: 18,
          descend: 0.45,
          hold: 1,
          ascend: 0.45,
        }),
        act("kneel", {
          kind: "sitBack",
          knee: "right",
          step: 0.4,
          lower: 0.5,
          settle: 0.3,
          hold: 2.5,
          rise: false,
          posture: "entered",
        }),
        act("lieDown", { kind: "supine", from: "low", stage: 0.8, hold: 1 }),
      ]),
      person("bex", "m1", -1.2, 0, 0, [
        act("sunSalutation", {
          lead: "right",
          raise: 0.6,
          fold: 0.7,
          stepBack: 0.5,
          plank: 0.4,
          footLift: 0.08,
          lower: 0.7,
          upward: 0.7,
          downward: 0.7,
          hold: 1,
          elbow: 90,
          exit: { stepIn: 0.5, fold: 0.5, reach: 0.6, stand: 0.5 },
        }),
        act("martialArt", {
          kind: "frontStance",
          lead: "right",
          target: {
            type: "proportional",
            of: { type: "site", site: "soleRight" },
            axes: "heading",
            z: { metres: 0.45 },
          },
          lift: 0.06,
          shift: 0.35,
          enter: 0.45,
          ready: {
            posture: {
              joints: {
                spine: { abduction: 35, twist: -30 },
                chest: { abduction: 25 },
                leftUpperArm: { abduction: 90 },
                rightUpperArm: { abduction: 90 },
              },
            },
          },
          hold: 1.5,
          exit: 0.45,
          settle: 0.35,
          hands: "flat",
        }),
      ]),
      person("cas", "f2", 1.2, 0, 0, [
        quadStretch(0.5),
        act("stretch", {
          kind: "neckSide",
          side: "right",
          share: 0.9,
          enter: 1.5,
          hold: 0.5,
          release: 1.5,
        }),
        standingWorkout("chestStretch", 1, CHEST_STRETCH_EFFORT, {
          tempo: { eccentricDuration: 0.8, bottomPauseDuration: 0.3, concentricDuration: 0.8 },
          pause: 0,
        }),
        standingWorkout("backSquat", 2, {
          pitch: 10,
          joints: {
            rightUpperLeg: { flexion: 90 },
            rightLowerLeg: { flexion: 90 },
            leftUpperLeg: { flexion: -15 },
            leftLowerLeg: { flexion: 90 },
            spine: { twist: 25 },
            chest: { twist: 20 },
          },
        }),
      ]),
      person("dov", "m2", 3.6, 0, 0, [
        act("sitOnFloor", { stage: 0.8, hold: 0.2 }),
        act("seatedFold", { enter: 1.1, hold: 1.5, release: 1.1, bend: [28, 15, 12] }),
        act("hurdlerStretch", { enter: 1.1, hold: 1.5, release: 1.1, side: "right", bend: [22, 12, 10], bent: [38, 18, 116] }),
      ]),
    ],
  ),
  scene(
    {
      id: "partner-stretch",
      title: "Partner stretch",
      summary:
        "A hamstring stretch with a partner: one lies on the back with the right leg raised straight, and the partner walks up and holds the raised calf.",
      setting: "gym",
      roles: { fly: "stretched", gia: "partner" },
      needs: [],
    },
    "partner-stretch",
    [
      person("fly", "m2", 0, 0, 0, [
        act("lieDown", { kind: "supine", from: "standing", stage: 0.8, hold: 0 }),
        act("pnfHamstring", {
          side: "right", initial: 70, relaxed: 81,
          raise: 1.2, acquire: 2.5, contract: 6, deepen: 0.8, hold: 1.8, release: 1.4,
        }, { anchor: "pnf" }),
      ]),
      person("gia", "f1", -1.1, 0.4, 90, [
        act(
          "approach",
          { target: at("fly", "calfRight"), at: 0.08 },
          // The helper approaches the raised calf from the stretched leg's side
          // as the first raised-leg hold begins, clear of the supine opposite leg.
          { sync: { of: "pnf", event: "reachEnd1" } },
        ),
        act("touch", {
          approach: 0.4,
          hold: 7.5,
          withdraw: 0.4,
          hands: [
            {
              side: "right",
              surface: "palm",
              target: { type: "site", entity: "fly", site: "calfRight" },
            },
          ],
        }),
      ]),
    ],
  ),
];

interface ICarryStation {
  x: number;
  z: number;
  height: number;
  side: number;
}

interface IEntityTarget {
  entity: string;
}
