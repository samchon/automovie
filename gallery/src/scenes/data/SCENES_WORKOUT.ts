import { AutoMovieArchetypeSled } from "@automovie/archetypes";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetOffset,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanSupport,
  IAutoMovieMotionTarget,
} from "@automovie/interface";
import { AutoMovieMotionHumanPace, AutoMovieMotionHumanPropActs } from "@automovie/motions";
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

const CURL_REST: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: 0,
  roll: 0,
  yaw: 0,
  joints: {
    leftUpperArm: [0, 5, 0],
    rightUpperArm: [0, 5, 0],
    leftLowerArm: [5, 0, 0],
    rightLowerArm: [5, 0, 0],
  },
};
const CURL_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: 0,
  roll: 0,
  yaw: 0,
  joints: {
    leftUpperArm: [0, 5, 0],
    rightUpperArm: [0, 5, 0],
    leftLowerArm: [140, 0, 0],
    rightLowerArm: [140, 0, 0],
  },
};
const TRICEPS_EXT_REST: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: 0,
  roll: 0,
  yaw: 0,
  joints: {
    leftUpperArm: [172, 0, 0],
    rightUpperArm: [172, 0, 0],
    leftLowerArm: [135, 0, 0],
    rightLowerArm: [135, 0, 0],
  },
};
const TRICEPS_EXT_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: 0,
  roll: 0,
  yaw: 0,
  joints: {
    leftUpperArm: [172, 0, 0],
    rightUpperArm: [172, 0, 0],
    leftLowerArm: [5, 0, 0],
    rightLowerArm: [5, 0, 0],
  },
};
const LATERAL_RAISE_REST: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: 0,
  roll: 0,
  yaw: 0,
  joints: {
    leftUpperArm: [0, 8, 0],
    rightUpperArm: [0, 8, 0],
    leftLowerArm: [10, 0, 0],
    rightLowerArm: [10, 0, 0],
  },
};
const LATERAL_RAISE_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: 0,
  roll: 0,
  yaw: 0,
  joints: {
    leftUpperArm: [0, 88, 0],
    rightUpperArm: [0, 88, 0],
    leftLowerArm: [10, 0, 0],
    rightLowerArm: [10, 0, 0],
  },
};
const FRONT_RAISE_REST: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: 0,
  roll: 0,
  yaw: 0,
  joints: {
    leftUpperArm: [0, 3, 0],
    rightUpperArm: [0, 3, 0],
    leftLowerArm: [5, 0, 0],
    rightLowerArm: [5, 0, 0],
  },
};
const FRONT_RAISE_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: 0,
  roll: 0,
  yaw: 0,
  joints: {
    leftUpperArm: [88, 3, 0],
    rightUpperArm: [88, 3, 0],
    leftLowerArm: [5, 0, 0],
    rightLowerArm: [5, 0, 0],
  },
};
const SHRUG_REST: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: 0,
  roll: 0,
  yaw: 0,
  joints: { leftLowerArm: [5, 0, 0], rightLowerArm: [5, 0, 0] },
};
const SHRUG_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: 0,
  roll: 0,
  yaw: 0,
  joints: {
    leftLowerArm: [5, 0, 0],
    rightLowerArm: [5, 0, 0],
    leftShoulder: [0, 20, 0],
    rightShoulder: [0, 20, 0],
  },
};
const BENT_ROW_LEGS: IAutoMovieMotionHumanPose.IBodyShape["joints"] = {
  leftUpperLeg: [72, 0, 0],
  rightUpperLeg: [72, 0, 0],
  leftLowerLeg: [20, 0, 0],
  rightLowerLeg: [20, 0, 0],
  leftFoot: [8, 0, 0],
  rightFoot: [8, 0, 0],
};
const ROW_REST: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: 60,
  roll: 0,
  yaw: 0,
  joints: {
    neck: [-10, 0, 0],
    ...BENT_ROW_LEGS,
    leftUpperArm: [60, 0, 0],
    rightUpperArm: [60, 0, 0],
    leftLowerArm: [3, 0, 0],
    rightLowerArm: [3, 0, 0],
  },
};
const ROW_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: 60,
  roll: 0,
  yaw: 0,
  joints: {
    neck: [-10, 0, 0],
    ...BENT_ROW_LEGS,
    leftUpperArm: [15, 10, 0],
    rightUpperArm: [15, 10, 0],
    leftLowerArm: [110, 0, 0],
    rightLowerArm: [110, 0, 0],
  },
};
const FRONT_RACK: IAutoMovieMotionHumanPose.IBodyShape["joints"] = {
  leftUpperArm: [85, 5, 0],
  rightUpperArm: [85, 5, 0],
  leftLowerArm: [145, 0, 0],
  rightLowerArm: [145, 0, 0],
};
const FRONT_SQUAT_REST: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: 0,
  roll: 0,
  yaw: 0,
  joints: FRONT_RACK,
};
const FRONT_SQUAT_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: 20,
  roll: 0,
  yaw: 0,
  joints: {
    neck: [-10, 0, 0],
    leftUpperLeg: [105, 0, 0],
    rightUpperLeg: [105, 0, 0],
    leftLowerLeg: [120, 0, 0],
    rightLowerLeg: [120, 0, 0],
    leftFoot: [35, 0, 0],
    rightFoot: [35, 0, 0],
    ...FRONT_RACK,
  },
};
const GOBLET_RACK: IAutoMovieMotionHumanPose.IBodyShape["joints"] = {
  leftUpperArm: [35, 5, 0],
  rightUpperArm: [35, 5, 0],
  leftLowerArm: [135, 0, 0],
  rightLowerArm: [135, 0, 0],
};
const GOBLET_SQUAT_REST: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: 0,
  roll: 0,
  yaw: 0,
  joints: GOBLET_RACK,
};
const GOBLET_SQUAT_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: 25,
  roll: 0,
  yaw: 0,
  joints: {
    neck: [-10, 0, 0],
    leftUpperLeg: [112, 0, 0],
    rightUpperLeg: [112, 0, 0],
    leftLowerLeg: [120, 0, 0],
    rightLowerLeg: [120, 0, 0],
    leftFoot: [33, 0, 0],
    rightFoot: [33, 0, 0],
    ...GOBLET_RACK,
  },
};
const RDL_REST: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: 0,
  roll: 0,
  yaw: 0,
  joints: {
    leftUpperArm: [0, 5, 0],
    rightUpperArm: [0, 5, 0],
    leftLowerArm: [3, 0, 0],
    rightLowerArm: [3, 0, 0],
  },
};
const RDL_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: 60,
  roll: 0,
  yaw: 0,
  joints: {
    neck: [-10, 0, 0],
    leftUpperLeg: [70, 0, 0],
    rightUpperLeg: [70, 0, 0],
    leftLowerLeg: [15, 0, 0],
    rightLowerLeg: [15, 0, 0],
    leftFoot: [5, 0, 0],
    rightFoot: [5, 0, 0],
    leftUpperArm: [60, 0, 0],
    rightUpperArm: [60, 0, 0],
    leftLowerArm: [3, 0, 0],
    rightLowerArm: [3, 0, 0],
  },
};
const GOOD_MORNING_RACK: IAutoMovieMotionHumanPose.IBodyShape["joints"] = {
  leftUpperArm: [20, 80, 0],
  rightUpperArm: [20, 80, 0],
  leftLowerArm: [140, 0, 0],
  rightLowerArm: [140, 0, 0],
};
const GOOD_MORNING_REST: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: 0,
  roll: 0,
  yaw: 0,
  joints: GOOD_MORNING_RACK,
};
const GOOD_MORNING_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: 65,
  roll: 0,
  yaw: 0,
  joints: {
    neck: [-10, 0, 0],
    leftUpperLeg: [75, 0, 0],
    rightUpperLeg: [75, 0, 0],
    leftLowerLeg: [15, 0, 0],
    rightLowerLeg: [15, 0, 0],
    leftFoot: [5, 0, 0],
    rightFoot: [5, 0, 0],
    ...GOOD_MORNING_RACK,
  },
};
const CLEAN_REST: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: 65,
  roll: 0,
  yaw: 0,
  joints: {
    neck: [0, 0, 0],
    leftUpperLeg: [115, 0, 0],
    rightUpperLeg: [115, 0, 0],
    leftLowerLeg: [75, 0, 0],
    rightLowerLeg: [75, 0, 0],
    leftFoot: [25, 0, 0],
    rightFoot: [25, 0, 0],
    leftUpperArm: [65, 0, 0],
    rightUpperArm: [65, 0, 0],
    leftLowerArm: [3, 0, 0],
    rightLowerArm: [3, 0, 0],
  },
};
const CLEAN_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: 10,
  roll: 0,
  yaw: 0,
  joints: {
    neck: [0, 0, 0],
    leftUpperLeg: [47, 0, 0],
    rightUpperLeg: [47, 0, 0],
    leftLowerLeg: [55, 0, 0],
    rightLowerLeg: [55, 0, 0],
    leftFoot: [18, 0, 0],
    rightFoot: [18, 0, 0],
    ...FRONT_RACK,
  },
};
const SNATCH_REST: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: 60,
  roll: 0,
  yaw: 0,
  joints: {
    neck: [0, 0, 0],
    leftUpperLeg: [117, 0, 0],
    rightUpperLeg: [117, 0, 0],
    leftLowerLeg: [85, 0, 0],
    rightLowerLeg: [85, 0, 0],
    leftFoot: [28, 0, 0],
    rightFoot: [28, 0, 0],
    leftUpperArm: [60, 30, 0],
    rightUpperArm: [60, 30, 0],
    leftLowerArm: [3, 0, 0],
    rightLowerArm: [3, 0, 0],
  },
};
const SNATCH_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: 15,
  roll: 0,
  yaw: 0,
  joints: {
    neck: [0, 0, 0],
    leftUpperLeg: [98, 0, 0],
    rightUpperLeg: [98, 0, 0],
    leftLowerLeg: [115, 0, 0],
    rightLowerLeg: [115, 0, 0],
    leftFoot: [32, 0, 0],
    rightFoot: [32, 0, 0],
    leftUpperArm: [165, 30, 0],
    rightUpperArm: [165, 30, 0],
    leftLowerArm: [3, 0, 0],
    rightLowerArm: [3, 0, 0],
  },
};
const PRESS_REST: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: 0,
  roll: 0,
  yaw: 0,
  joints: {
    leftUpperArm: [70, 20, 0],
    rightUpperArm: [70, 20, 0],
    leftLowerArm: [140, 0, 0],
    rightLowerArm: [140, 0, 0],
  },
};
const PRESS_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: 0,
  roll: 0,
  yaw: 0,
  joints: {
    leftUpperArm: [178, 0, 0],
    rightUpperArm: [178, 0, 0],
    leftLowerArm: [3, 0, 0],
    rightLowerArm: [3, 0, 0],
  },
};
const CALF_RAISE_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: 0,
  roll: 0,
  yaw: 0,
  joints: {
    leftFoot: [-30, 0, 0],
    rightFoot: [-30, 0, 0],
    leftToes: [30, 0, 0],
    rightToes: [30, 0, 0],
  },
};
const CHEST_STRETCH_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: 0,
  roll: 0,
  yaw: 0,
  joints: {
    chest: [-10, 0, 0],
    leftUpperArm: [-15, 90, 0],
    rightUpperArm: [-15, 90, 0],
    leftLowerArm: [3, 0, 0],
    rightLowerArm: [3, 0, 0],
  },
};
const PARALLEL_SQUAT_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: 40,
  joints: {
    neck: { flexion: -20 },
    leftUpperLeg: { flexion: 130 },
    rightUpperLeg: { flexion: 130 },
    leftLowerLeg: { flexion: 125 },
    rightLowerLeg: { flexion: 125 },
    leftFoot: { flexion: 35 },
    rightFoot: { flexion: 35 },
    leftUpperArm: { flexion: 130, abduction: 5 },
    rightUpperArm: { flexion: 130, abduction: 5 },
    leftLowerArm: { flexion: 5 },
    rightLowerArm: { flexion: 5 },
  },
};
/** Thighs level and shins upright against the wall. */
const WALL_SIT: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: 0,
  joints: {
    leftUpperLeg: { flexion: 90 },
    rightUpperLeg: { flexion: 90 },
    leftLowerLeg: { flexion: 90 },
    rightLowerLeg: { flexion: 90 },
  },
};

function standingWorkout(
  kind: AutoMovieMotionHumanWorkout.Standing,
  count: number,
  effort: IAutoMovieMotionHumanPose.IBodyShape,
  options: {
    side?: AutoMovieHumanSide;
    rest?: IAutoMovieMotionHumanPose.IBodyShape | "entered";
    pause?: number;
    tempo: AutoMovieMotionHumanWorkout.IRepetition["tempo"];
  },
): SceneBuild.Action {
  return act("workout", {
    kind,
    count,
    tempo: options.tempo,
    pause: options.pause ?? 0,
    effort,
    rest: options.rest ?? "entered",
    ...(options.side === undefined ? {} : { side: options.side }),
  });
}

const BOTH_FEET: readonly IAutoMovieMotionHumanSupport.IContact[] = [
  { part: "leftFoot", kind: "bear" },
  { part: "rightFoot", kind: "bear" },
];

const DRILL_REST_ARMS: IAutoMovieMotionHumanPose.IBodyShape = {
  joints: {
    leftUpperArm: { abduction: 10 },
    rightUpperArm: { abduction: 10 },
    leftLowerArm: { flexion: 60 },
    rightLowerArm: { flexion: 60 },
  },
};

function legDrill(
  flexion: { upperLeg: number; lowerLeg: number; foot: number },
  count: number,
  upSeconds: number,
  downSeconds: number,
): SceneBuild.Action {
  const stances: IAutoMovieMotionHumanSupport.IStance[] = [];
  for (let i: number = 0; i < count; i++) {
    const leg: AutoMovieHumanSide = i % 2 === 0 ? "right" : "left";
    const stance: AutoMovieHumanSide = leg === "right" ? "left" : "right";
    stances.push(
      {
        contacts: [{ part: stance === "left" ? "leftFoot" : "rightFoot", kind: "bear" }],
        free: [leg === "left" ? "leftFoot" : "rightFoot"],
        duration: upSeconds,
        prefer: {
          joints: {
            [`${leg}UpperLeg`]: { flexion: flexion.upperLeg },
            [`${leg}LowerLeg`]: { flexion: flexion.lowerLeg },
            [`${leg}Foot`]: { flexion: flexion.foot },
            [`${leg}UpperArm`]: { flexion: -30, abduction: 10 },
            [`${stance}UpperArm`]: { flexion: 45, abduction: 10 },
            leftLowerArm: { flexion: 90 },
            rightLowerArm: { flexion: 90 },
          },
        },
      },
      {
        contacts: BOTH_FEET,
        duration: downSeconds,
        prefer: DRILL_REST_ARMS,
      },
    );
  }
  return act("support", { stances, ends: { kind: "standing" } });
}

const LUNGE_STOOD: IAutoMovieMotionHumanPose.IBodyShape = {
  joints: {
    leftUpperArm: { abduction: 5 },
    rightUpperArm: { abduction: 5 },
    leftLowerArm: { flexion: 5 },
    rightLowerArm: { flexion: 5 },
  },
};

function lungePlanted(lead: AutoMovieHumanSide): IAutoMovieMotionHumanPose.IBodyShape {
  const trail: AutoMovieHumanSide = lead === "left" ? "right" : "left";
  return {
    joints: {
      ...LUNGE_STOOD.joints,
      [`${lead}UpperLeg`]: { flexion: 30 },
      [`${lead}LowerLeg`]: { flexion: 15 },
      [`${trail}UpperLeg`]: { flexion: -20 },
      [`${trail}LowerLeg`]: { flexion: 20 },
    },
  };
}

function lungeBottom(
  lead: AutoMovieHumanSide,
  twist: boolean = false,
): IAutoMovieMotionHumanPose.IBodyShape {
  const trail: AutoMovieHumanSide = lead === "left" ? "right" : "left";
  const toward: 1 | -1 = lead === "left" ? 1 : -1;
  return {
    joints: {
      ...(twist
        ? {
            spine: [0, 0, 30 * toward] as const,
            chest: [0, 0, 25 * toward] as const,
            leftUpperArm: [80, 0, 0] as const,
            rightUpperArm: [80, 0, 0] as const,
            leftLowerArm: [10, 0, 0] as const,
            rightLowerArm: [10, 0, 0] as const,
          }
        : LUNGE_STOOD.joints),
      [`${lead}UpperLeg`]: { flexion: 90 },
      [`${lead}LowerLeg`]: { flexion: 90 },
      [`${lead}Foot`]: { flexion: 0 },
      [`${trail}UpperLeg`]: { flexion: 0 },
      [`${trail}LowerLeg`]: { flexion: 90 },
    },
  };
}

function splitSquat(
  side: AutoMovieHumanSide,
  count: number,
  eccentric: number = 2,
  concentric: number = 1,
): SceneBuild.Action {
  const leadPart: IAutoMovieMotionHumanSupport.Part =
    side === "left" ? "leftFoot" : "rightFoot";
  const trailPart: IAutoMovieMotionHumanSupport.Part =
    side === "left" ? "rightFoot" : "leftFoot";
  const strideTarget = {
    kind: "point" as const,
    at: { x: side === "left" ? 0.12 : -0.12, y: 0, z: 0.72 },
    frame: "performer" as const,
  };
  const stances: IAutoMovieMotionHumanSupport.IStance[] = [
    {
      contacts: [
        { part: trailPart, kind: "bear" },
        { part: leadPart, kind: "bear", target: strideTarget, step: true, lift: 0.06 },
      ],
      duration: 0.5,
      prefer: lungePlanted(side),
    },
  ];
  for (let i: number = 0; i < count; i++) {
    stances.push(
      {
        contacts: [
          { part: trailPart, kind: "bear" },
          { part: leadPart, kind: "bear" },
        ],
        duration: eccentric,
        prefer: lungeBottom(side),
      },
      {
        contacts: [
          { part: trailPart, kind: "bear" },
          { part: leadPart, kind: "bear" },
        ],
        duration: concentric,
        prefer: lungePlanted(side),
      },
    );
  }
  stances.push({
    contacts: [
      { part: trailPart, kind: "bear" },
      { part: leadPart, kind: "bear", step: true, lift: 0.06 },
    ],
    duration: 0.5,
    prefer: LUNGE_STOOD,
  });
  return act("support", { stances, ends: { kind: "standing" } });
}

function lungeExercise(
  side: AutoMovieHumanSide,
  count: number,
  eccentric: number,
  concentric: number,
  twist: boolean = false,
): SceneBuild.Action {
  const stances: IAutoMovieMotionHumanSupport.IStance[] = [];
  for (let i: number = 0; i < count; i++) {
    const lead: AutoMovieHumanSide =
      twist && i % 2 === 1 ? (side === "left" ? "right" : "left") : side;
    const leadPart: IAutoMovieMotionHumanSupport.Part =
      lead === "left" ? "leftFoot" : "rightFoot";
    const trailPart: IAutoMovieMotionHumanSupport.Part =
      lead === "left" ? "rightFoot" : "leftFoot";
    const strideTarget = {
      kind: "point" as const,
      at: { x: lead === "left" ? 0.12 : -0.12, y: 0, z: 0.72 },
      frame: "performer" as const,
    };
    const bottom: IAutoMovieMotionHumanPose.IBodyShape = lungeBottom(lead, twist);
    stances.push(
      {
        contacts: [
          { part: trailPart, kind: "bear" },
          { part: leadPart, kind: "bear", target: strideTarget, step: true, lift: 0.06 },
        ],
        duration: eccentric * 0.25,
        prefer: lungePlanted(lead),
      },
      {
        contacts: [
          { part: trailPart, kind: "bear" },
          { part: leadPart, kind: "bear" },
        ],
        duration: eccentric * 0.75,
        prefer: bottom,
      },
      ...(twist
        ? [
            {
              contacts: [
                { part: trailPart, kind: "bear" as const },
                { part: leadPart, kind: "bear" as const },
              ],
              duration: 0.5,
              prefer: bottom,
            },
          ]
        : []),
      {
        contacts: [
          { part: trailPart, kind: "bear" },
          { part: leadPart, kind: "bear" },
        ],
        duration: concentric * 0.75,
        prefer: lungePlanted(lead),
      },
      {
        contacts: [
          { part: trailPart, kind: "bear" },
          { part: leadPart, kind: "bear", step: true, lift: 0.06 },
        ],
        duration: concentric * 0.25,
        prefer: LUNGE_STOOD,
      },
    );
  }
  return act("support", { stances, ends: { kind: "standing" } });
}

function stepUp(
  side: AutoMovieHumanSide,
  count: number,
  on: IAutoMovieMotionTarget,
): SceneBuild.Action {
  const leadPart: IAutoMovieMotionHumanSupport.Part =
    side === "left" ? "leftFoot" : "rightFoot";
  const trailPart: IAutoMovieMotionHumanSupport.Part =
    side === "left" ? "rightFoot" : "leftFoot";
  const climbing: IAutoMovieMotionHumanPose.IBodyShape = {
    pitch: 10,
    joints: {
      [`${side}UpperLeg`]: { flexion: 60 },
      [`${side}LowerLeg`]: { flexion: 80 },
    },
  };
  const upright: IAutoMovieMotionHumanPose.IBodyShape = { pitch: 0, joints: {} };
  const stances: IAutoMovieMotionHumanSupport.IStance[] = [];
  for (let i: number = 0; i < count; i++) {
    stances.push(
      {
        contacts: [
          { part: trailPart, kind: "bear" },
          { part: leadPart, kind: "bear", target: "on", inset: 0.5, lift: 0.08 },
        ],
        duration: 1,
        prefer: climbing,
      },
      {
        contacts: [
          { part: leadPart, kind: "bear", target: "on", inset: 0.5 },
          { part: trailPart, kind: "bear", target: "on", inset: 0.5, lift: 0.08 },
        ],
        duration: 1,
        prefer: upright,
      },
      {
        contacts: [
          { part: leadPart, kind: "bear", target: "on", inset: 0.5 },
          { part: trailPart, kind: "bear", step: true, lift: 0.08 },
        ],
        duration: 1,
        prefer: climbing,
      },
      {
        contacts: [
          { part: trailPart, kind: "bear" },
          { part: leadPart, kind: "bear", step: true, lift: 0.08 },
        ],
        duration: 1,
        prefer: upright,
      },
    );
  }
  return act("support", { on, stances, ends: { kind: "standing" } });
}

function triangleStretch(hold: number): SceneBuild.Action {
  const maxShare: IAutoMovieMotionHumanPose.IRangeShare = {
    type: "jointRange",
    share: 0.9,
    toward: "maximum",
  };
  const stood: IAutoMovieMotionHumanPose.IBodyShape = {
    pitch: 0,
    roll: 0,
    joints: {
      leftUpperArm: [0, 5, 0],
      rightUpperArm: [0, 5, 0],
      leftLowerArm: [5, 0, 0],
      rightLowerArm: [5, 0, 0],
    },
  };
  const astride: IAutoMovieMotionHumanPose.IBodyShape = {
    upright: "chest",
    within: 0.9,
    joints: {
      ...stood.joints,
      leftLowerLeg: { flexion: 0 },
      rightLowerLeg: { flexion: 0 },
    },
  };
  const posture: IAutoMovieMotionHumanPose.IBodyShape = {
    within: 0.9,
    joints: {
      leftUpperArm: [0, 90, 0],
      rightUpperArm: [0, 90, 0],
      leftLowerArm: [0, 0, 0],
      rightLowerArm: [0, 0, 0],
      rightUpperLeg: { abduction: maxShare, twist: maxShare },
      rightLowerLeg: { flexion: 0 },
      leftLowerLeg: { flexion: 0 },
      leftFoot: { flexion: maxShare },
      spine: { abduction: maxShare, twist: maxShare },
      chest: { abduction: maxShare, twist: maxShare },
      neck: { twist: maxShare },
      head: { twist: maxShare },
    },
  };
  const backTarget = {
    kind: "point" as const,
    at: { x: 0.12, y: 0, z: -0.75 },
    frame: "performer" as const,
  };
  return act("support", {
    stances: [
      {
        contacts: [
          { part: "rightFoot", kind: "bear" },
          { part: "leftFoot", kind: "bear", target: backTarget, step: true, lift: 0.06 },
        ],
        duration: 0.8,
        prefer: astride,
      },
      { contacts: BOTH_FEET, duration: 0.7, prefer: posture },
      { contacts: BOTH_FEET, duration: hold, prefer: posture },
      { contacts: BOTH_FEET, duration: 0.7, prefer: astride },
      {
        contacts: [
          { part: "rightFoot", kind: "bear" },
          { part: "leftFoot", kind: "bear", step: true, lift: 0.06 },
        ],
        duration: 0.8,
        prefer: stood,
      },
    ],
    ends: { kind: "standing" },
  });
}

function crossBodyStretch(side: AutoMovieHumanSide, hold: number): SceneBuild.Action {
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  return act("drillDrill", {
    kind: "shoulderStretch",
    side,
    count: 1,
    enter: 0.3,
    reach: 1.5,
    hold,
    return: 1.5,
    release: 0.3,
    effort: {
      joints: {
        [`${side}UpperArm`]: {
          flexion: 90,
          abduction: { type: "jointRange", share: 0.9, toward: "minimum" },
        },
        [`${side}LowerArm`]: [0, 0, 0],
        [`${other}UpperArm`]: [45, 0, 0],
        [`${other}LowerArm`]: [90, 0, 0],
      },
    },
  });
}

const SHOULDER_ORBIT: AutoMovieMotionHumanExpression.IOrbit = {
  enter: { duration: 0.3, angles: { leftShoulder: [0, 12, 0], rightShoulder: [0, 12, 0] } },
  peak: { duration: 0.3, angles: { leftShoulder: [12, 0, 0], rightShoulder: [12, 0, 0] } },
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
  return legDrill({ upperLeg: 90, lowerLeg: 90, foot: -15 }, count, legSeconds, legSeconds);
}

function buttKicks(count: number): SceneBuild.Action {
  return legDrill({ upperLeg: 10, lowerLeg: 130, foot: -20 }, count, 0.3, 0.3);
}

function quadStretch(hold: number): SceneBuild.Action {
  return act("drillDrill", {
    kind: "quadStretch",
    side: "right",
    count: 1,
    enter: 0.3,
    reach: 1.5,
    hold,
    return: 1.5,
    release: 0.3,
    effort: {
      joints: {
        rightUpperLeg: {
          flexion: { type: "jointRange", share: 0.9, toward: "minimum" },
        },
        rightLowerLeg: [130, 0, 0],
        rightUpperArm: [-45, 0, 0],
        rightLowerArm: [45, 0, 0],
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
  hold: 1.8,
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
        standingWorkout("curl", 2, CURL_EFFORT, {
          rest: CURL_REST,
          tempo: { eccentricDuration: 0.9, bottomPauseDuration: 0, concentricDuration: 1.2 },
        }),
        act("fanSelf", {
          hand: "right",
          approach: 0.4,
          hold: 0.4,
          recover: 0.4,
          strokes: 6,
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
        standingWorkout("tricepsExtension", 2, TRICEPS_EXT_EFFORT, {
          rest: TRICEPS_EXT_REST,
          tempo: { eccentricDuration: 0.9, bottomPauseDuration: 0, concentricDuration: 1.2 },
        }),
      ]),
      person("bud", "m1", 0, 0, 0, [
        standingWorkout("lateralRaise", 2, LATERAL_RAISE_EFFORT, {
          rest: LATERAL_RAISE_REST,
          tempo: { eccentricDuration: 0.9, bottomPauseDuration: 0, concentricDuration: 1.2 },
        }),
        shoulderRoll(1),
        standingWorkout("frontRaise", 2, FRONT_RAISE_EFFORT, {
          rest: FRONT_RAISE_REST,
          tempo: { eccentricDuration: 0.9, bottomPauseDuration: 0, concentricDuration: 1.2 },
        }),
      ]),
      person("cid", "m2", 1.8, 0, 0, [
        standingWorkout("shrug", 3, SHRUG_EFFORT, {
          rest: SHRUG_REST,
          tempo: { eccentricDuration: 0.6, bottomPauseDuration: 0, concentricDuration: 0.8 },
        }),
        standingWorkout("bentOverRow", 2, ROW_EFFORT, {
          rest: ROW_REST,
          tempo: { eccentricDuration: 0.9, bottomPauseDuration: 0, concentricDuration: 1.2 },
        }),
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
        standingWorkout("frontSquat", 2, FRONT_SQUAT_EFFORT, {
          rest: FRONT_SQUAT_REST,
          tempo: { eccentricDuration: 1.8, bottomPauseDuration: 0, concentricDuration: 1.2 },
        }),
        standingWorkout("gobletSquat", 2, GOBLET_SQUAT_EFFORT, {
          rest: GOBLET_SQUAT_REST,
          tempo: { eccentricDuration: 1.8, bottomPauseDuration: 0, concentricDuration: 1.2 },
        }),
      ]),
      person("eva", "f1", -0.8, 0, 0, [
        standingWorkout("romanianDeadlift", 2, RDL_EFFORT, {
          rest: RDL_REST,
          tempo: { eccentricDuration: 1.8, bottomPauseDuration: 0, concentricDuration: 1.2 },
        }),
        standingWorkout("goodMorning", 2, GOOD_MORNING_EFFORT, {
          rest: GOOD_MORNING_REST,
          tempo: { eccentricDuration: 1.8, bottomPauseDuration: 0, concentricDuration: 1.2 },
        }),
      ]),
      person("fox", "m1", 0.8, 0, 0, [
        standingWorkout("powerClean", 1, CLEAN_EFFORT, {
          rest: CLEAN_REST,
          tempo: { eccentricDuration: 0.75, bottomPauseDuration: 0.2, concentricDuration: 1.8 },
        }),
        shoulderRoll(1),
        standingWorkout("snatch", 1, SNATCH_EFFORT, {
          rest: SNATCH_REST,
          tempo: { eccentricDuration: 0.8, bottomPauseDuration: 0.3, concentricDuration: 2 },
        }),
        act("gesture", galleryGestureStroke({ kind: "fistPump", count: 1, pump: FIST_PUMP })),
      ]),
      person("gia", "f2", 2.4, 0, 0, [
        standingWorkout("overheadPress", 2, PRESS_EFFORT, {
          rest: PRESS_REST,
          tempo: { eccentricDuration: 1, bottomPauseDuration: 0, concentricDuration: 1 },
        }),
        act("pickUp", { prop: "pressBar", handle: "gripLeft", hand: "left", lift: 0, reach: 0.45 }),
        act("pickUp", { prop: "pressBar", handle: "gripRight", hand: "right", lift: 0, reach: 0.45 }),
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
      {
        ...object("bench", "createBench", "flat", 2.4, -0.56, 0, 0, {
          length: 1.25, mass: 30, pad: 0.05, leg: 0.03, inset: 0.15, seat: 0.3,
        }),
        fixed: true,
      },
      // The rack's rest lies 70 mm in front of its posts, on the bar axis.
      {
        ...object("rack", "createRack", "squat", 2.4, 0.35, 0, 0, {
          width: 1.1, height: 2, post: 0.06, hook: 0.08, lip: 0.02, barDiameter: 0.028, mass: 54,
        }),
        fixed: true,
      },
      object("pressBar", "createBarbell", "womens", 2.4, 0.28, 0, 0.9, { load: 0, grip: 0.6, hand: 0.1 }),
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
        splitSquat("right", 2),
        act("workout", {
          kind: "wallSit",
          seated: WALL_SIT,
          lower: 0.8,
          hold: 1.5,
          rise: 0.8,
          on: { kind: "prop", subject: "wall", point: "face" },
        }),
        quadStretch(0.5),
      ]),
      person("ike", "f2", -0.8, 0, 0, [
        standingWorkout("calfRaise", 3, CALF_RAISE_EFFORT, {
          tempo: { eccentricDuration: 0.6, bottomPauseDuration: 0.3, concentricDuration: 0.8 },
        }),
        act("drillDrill", {
          kind: "squat",
          side: "right",
          count: 3,
          enter: 0.3,
          reach: 2.0,
          hold: 0,
          return: 1.0,
          release: 0.3,
          effort: PARALLEL_SQUAT_EFFORT,
        }),
      ]),
      person("jem", "m2", 0.8, 0, 0, [
        stepUp("right", 3, { kind: "prop", subject: "box", point: "surface" }),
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
          loweredPitch: -60,
          hold: 0.3,
        }),
        lungeExercise("right", 2, 1.5, 1),
      ]),
    ],
    [
      {
        ...object("box", "createPlyoBox", "wood", BOX.x, BOX.z, 0, 0, {
          height: BOX.height,
          width: BOX.side,
          depth: BOX.side,
          mass: 19,
        }),
        fixed: true,
      },
      {
        ...object("bench", "createBench", "flat", 2.4, -0.6, 270, 0, {
          length: 1.25, mass: 30, pad: 0.05, leg: 0.03, inset: 0.15, seat: 0.3,
        }),
        fixed: true,
      },
      {
        ...object("wall", "createWall", "full", -2.4, -0.6, 0, 0, {
          height: 2.5, length: 2.4384, thickness: 0.2, mass: 1250,
        }),
        fixed: true,
      },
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
        crossBodyStretch("right", 0.3),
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
        act("rest", { left: "hip", right: "hip", hold: 1.2, approach: 0.35 }),
        highKneesDrill(4, 0.35),
      ]),
    ],
    [
      {
        ...object("bench", "createBench", "flat", -0.8, 1.1, 90, 0, {
          length: 1.25, mass: 30, pad: 0.05, leg: 0.03, inset: 0.15, seat: 0.3,
        }),
        fixed: true,
      },
      {
        ...object("backBench", "createBench", "flat", -0.8, -1, 90, 0, {
          length: 1.25, mass: 30, pad: 0.05, leg: 0.03, inset: 0.15, seat: 0.3,
        }),
        fixed: true,
      },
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
        act("inchworm", { count: 1, stride: 0.35, lift: 0.04, lower: 1, cycle: 1.2, rise: 1 }),
        act("bearCrawl", { count: 2, stride: 0.35, lift: 0.04, lower: 1, cycle: 1.2 }),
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
          width: 0.4,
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
          width: 0.6,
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
      {
        ...object("barS", "createPullUpBar", "gym", -0.8, 0, 0, 0, {
          height: 2, length: 1.15, diameter: 0.031, upright: 0.03, mass: 27.5,
        }),
        fixed: true,
      },
      {
        ...object("barT", "createPullUpBar", "gym", 0.8, 0, 0, 0, {
          height: 2, length: 1.15, diameter: 0.031, upright: 0.03, mass: 27.5,
        }),
        fixed: true,
      },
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
          footrests: true,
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
          footrests: true,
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
        act("run", { to: to(2.4, 4), pace: AutoMovieMotionHumanPace.RUN }),
        buttKicks(4),
        act("run", { to: to(2.4, -3), pace: AutoMovieMotionHumanPace.RUN }),
        act("aSkip", {
          pairs: 3, lead: "right", dip: 30, knee: [80, 85], arms: [45, -22, 90],
          timing: { drive: 0.15, push: 0.13, flight: 0.19, absorb: 0.13, return: 0.15 },
        }),
      ]),
    ],
    [
      // The seat front at the catch is 0.3192 m ahead of the rail centre.
      // Start with it a handbreadth behind Uli's standing position.
      {
        ...object("erg", "createRowingMachine", undefined, -2.4, -0.42, 0, 0, {
          handleWidth: 0.5, rail: 0.08, seatWidth: 0.3, seatDepth: 0.25, seatThickness: 0.05,
          reach: 0.9, plateWidth: 0.12, plateHeight: 0.28, plateThickness: 0.02, tilt: 40,
          grip: 0.032, footDepth: 0.06, caseWidth: 0.5, caseHeight: 0.5, caseDepth: 0.3,
          handleRise: 0.35, handleInset: 0.32, plateInset: 0.55, plateGap: 0.04,
          seatTravel: 0.8, handleTravel: 1.1,
        }),
        fixed: true,
      },
      {
        ...object("bike", "createExerciseBike", undefined, -2.4, 2.65, 0, 0, {
          saddleHeight: 0.80, handlebarWidth: 0.48, crank: 0.165, handlebarHeight: 1.075,
          saddleWidth: 0.16, bracket: 0.3, reach: 0.45, setback: 0.2, stance: 0.16, grip: 0.03,
          hand: 0.12, pedalWidth: 0.09, pedalDepth: 0.08, pedalThickness: 0.02,
          saddleDepth: 0.26, saddleThickness: 0.03, baseHeight: 0.06, tube: 0.025, crankRadius: 0.01,
        }),
        fixed: true,
      },
      {
        ...object("rope", "createJumpRope", undefined, -0.8, 0.12, 0, 0.94, {
          cable: "10ft", handle: "SR-1", mass: 0.15,
          swing: { separation: 0.48, reach: 0.93 },
        }),
        fixed: true,
      },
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
          force: AutoMovieMotionHumanPropActs.FORCES.MODERATE,
          to: to(-1, 0.2),
          left: "left",
          right: "right",
          set: 0.4,
          recover: 0.5,
          steps: SLED_STEPS,
        }, { anchor: "heavy-sled" }),
        shoulderRoll(1),
        act("walk", { to: to(-1, -2) }),
        act("rest", { left: "hip", right: "hip", hold: 1, approach: 0.35 }),
      ]),
      // A farmer's walk, as farmers-carry lays it out: the bells stand before
      // her feet, and she sets them down before her feet on her return.
      person("zed", "f1", 1, -2, 0, [
        act("pickUp", { prop: "bellL", handle: "grip", hand: "left", lift: 0.08, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("left") }),
        act("pickUp", { prop: "bellR", handle: "grip", hand: "right", lift: 0.08, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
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
        act("putDown", { prop: "bellL", hand: "left", to: { x: 0.75, y: 0, z: -2.3 }, carry: 0.45, releaseSeconds: 0.2, release: 0.35, setback: 0.05, retreat: 0.05 }),
        act("putDown", { prop: "bellR", hand: "right", to: { x: 1.25, y: 0, z: -2.3 }, carry: 0.45, releaseSeconds: 0.2, release: 0.35, setback: 0.05, retreat: 0.05 }),
        shoulderRoll(1),
      ]),
    ],
    [
      object("sled", "createSled", undefined, WORK_SLED.x, WORK_SLED.z, 0, 0, {
        model: WORK_SLED.model, spacing: 0.45, base: 0.1, hand: 0.12, pole: 0.04, poleMass: 2.3,
      }),
      {
        ...object("sled-load", "createKettlebell", "competition", WORK_SLED.x,
          WORK_SLED.z + AutoMovieArchetypeSled.MODELS[WORK_SLED.model].length! / 2,
          0, WORK_SLED.base, { diameter: 0.21, window: 0.12 }),
        mounted: { prop: "sled", point: "deck", offset: {
          position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
        } },
      },
      object("bellL", "createKettlebell", "competition", 1.25, -1.7, 0, 0, { diameter: 0.21, window: 0.12 }),
      object("bellR", "createKettlebell", "competition", 0.75, -1.7, 0, 0, { diameter: 0.21, window: 0.12 }),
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
        act("pickUp", { prop: "bellL", handle: "grip", hand: "left", lift: 0.08, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("left") }),
        act("pickUp", { prop: "bellR", handle: "grip", hand: "right", lift: 0.08, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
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
      object("bellL", "createKettlebell", "competition", 0.25, -1.7, 0, 0, { diameter: 0.21, window: 0.12 }),
      object("bellR", "createKettlebell", "competition", -0.25, -1.7, 0, 0, { diameter: 0.21, window: 0.12 }),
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
        act("lieDown", { kind: "supine", side: "right", from: "low", stage: 0.8, hold: 1 }),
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
        triangleStretch(1.5),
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
          tempo: { eccentricDuration: 1.5, bottomPauseDuration: 0.3, concentricDuration: 1.5 },
        }),
        lungeExercise("right", 2, 2, 1, true),
      ]),
      person("dov", "m2", 3.6, 0, 0, [
        act("sitOnFloor", { lead: "right", side: "right", kneel: 0.8, stage: 0.8, hold: 0.2 }),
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
        act("lieDown", { kind: "supine", lead: "left", side: "left", from: "standing", kneel: 0.8, stage: 0.8, hold: 0 }),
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
