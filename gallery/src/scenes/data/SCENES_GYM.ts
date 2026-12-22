import { AutoMovieMotionHumanBend } from "@automovie/motions";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanPunch,
  IAutoMovieMotionHumanReach,
  IAutoMovieMotionHumanSupport,
} from "@automovie/interface";
import type {
  AutoMovieMotionHumanGuard,
  AutoMovieMotionHumanMat,
  AutoMovieMotionHumanStrike,
  AutoMovieMotionHumanWorkout,
} from "@automovie/motions";

import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";

const { act, object, person, scene }: typeof SceneBuild = SceneBuild;

const SQUAT_RACK: IAutoMovieMotionHumanPose.IBodyShape["joints"] = {
  leftUpperArm: [20, 60, 0],
  rightUpperArm: [20, 60, 0],
  leftLowerArm: [140, 0, 0],
  rightLowerArm: [140, 0, 0],
};

const GOBLET_RACK: IAutoMovieMotionHumanPose.IBodyShape["joints"] = {
  leftUpperArm: [35, 5, 0],
  rightUpperArm: [35, 5, 0],
  leftLowerArm: [135, 0, 0],
  rightLowerArm: [135, 0, 0],
};

const BACK_SQUAT_REST: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: 0,
  roll: 0,
  yaw: 0,
  joints: SQUAT_RACK,
};

const BACK_SQUAT_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: 35,
  roll: 0,
  yaw: 0,
  joints: {
    neck: [-10, 0, 0],
    leftUpperLeg: [120, 0, 0],
    rightUpperLeg: [120, 0, 0],
    leftLowerLeg: [115, 0, 0],
    rightLowerLeg: [115, 0, 0],
    leftFoot: [30, 0, 0],
    rightFoot: [30, 0, 0],
    ...SQUAT_RACK,
  },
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

const DEADLIFT_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: 70,
  roll: 0,
  yaw: 0,
  joints: {
    neck: [-25, 0, 0],
    leftUpperLeg: [120, 0, 0],
    rightUpperLeg: [120, 0, 0],
    leftLowerLeg: [75, 0, 0],
    rightLowerLeg: [75, 0, 0],
    leftFoot: [25, 0, 0],
    rightFoot: [25, 0, 0],
    leftUpperArm: [70, 5, 0],
    rightUpperArm: [70, 5, 0],
    leftLowerArm: [3, 0, 0],
    rightLowerArm: [3, 0, 0],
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

const SWING_REST: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: 50,
  roll: 0,
  yaw: 0,
  joints: {
    neck: [-20, 0, 0],
    leftUpperLeg: [70, 0, 0],
    rightUpperLeg: [70, 0, 0],
    leftLowerLeg: [30, 0, 0],
    rightLowerLeg: [30, 0, 0],
    leftFoot: [10, 0, 0],
    rightFoot: [10, 0, 0],
    leftUpperArm: [25, 0, 0],
    rightUpperArm: [25, 0, 0],
    leftLowerArm: [3, 0, 0],
    rightLowerArm: [3, 0, 0],
  },
};

const SWING_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: -3,
  roll: 0,
  yaw: 0,
  joints: {
    neck: [0, 0, 0],
    leftUpperLeg: [-3, 0, 0],
    rightUpperLeg: [-3, 0, 0],
    leftLowerLeg: [0, 0, 0],
    rightLowerLeg: [0, 0, 0],
    leftFoot: [0, 0, 0],
    rightFoot: [0, 0, 0],
    leftUpperArm: [87, 0, 0],
    rightUpperArm: [87, 0, 0],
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

const LEG_SWING_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: 0,
  roll: 0,
  yaw: 0,
  joints: {
    rightUpperLeg: [60, 0, 0],
    rightLowerLeg: [5, 0, 0],
  },
};

const ARM_CIRCLE_REST: IAutoMovieMotionHumanPose.IBodyShape = {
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

const ARM_CIRCLE_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: 0,
  roll: 0,
  yaw: 0,
  joints: {
    leftUpperArm: [175, 5, 0],
    rightUpperArm: [175, 5, 0],
    leftLowerArm: [3, 0, 0],
    rightLowerArm: [3, 0, 0],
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

const TRICEPS_STRETCH_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: 0,
  roll: 0,
  yaw: 0,
  joints: {
    leftUpperArm: [150, 0, 0],
    leftLowerArm: [100, 0, 0],
    rightUpperArm: [170, 0, 0],
    rightLowerArm: [140, 0, 0],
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

const STRETCH_STOOD: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: 0,
  roll: 0,
  joints: {
    leftUpperArm: [0, 5, 0],
    rightUpperArm: [0, 5, 0],
    leftLowerArm: [5, 0, 0],
    rightLowerArm: [5, 0, 0],
  },
};

const STRETCH_ASTRIDE: IAutoMovieMotionHumanPose.IBodyShape = {
  upright: "chest",
  within: 0.9,
  joints: {
    ...STRETCH_STOOD.joints,
    leftLowerLeg: { flexion: 0 },
    rightLowerLeg: { flexion: 0 },
  },
};

const STRETCH_OVERHEAD_ARMS: IAutoMovieMotionHumanPose.IBodyShape["joints"] = {
  leftUpperArm: [170, 0, 0],
  rightUpperArm: [170, 0, 0],
  leftLowerArm: [15, 0, 0],
  rightLowerArm: [15, 0, 0],
};

function splitStretch(
  kind: "warriorOne" | "warriorTwo" | "triangle" | "calf",
  hold: number,
  side: AutoMovieHumanSide = "right",
): SceneBuild.Action {
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const moving: AutoMovieHumanSide = kind === "calf" ? side : other;
  const planted: AutoMovieHumanSide = moving === "left" ? "right" : "left";
  const movingPart: IAutoMovieMotionHumanSupport.Part =
    moving === "left" ? "leftFoot" : "rightFoot";
  const plantedPart: IAutoMovieMotionHumanSupport.Part =
    planted === "left" ? "leftFoot" : "rightFoot";
  const maxShare: IAutoMovieMotionHumanPose.IRangeShare = {
    type: "jointRange",
    share: 0.9,
    toward: "maximum",
  };
  const minShare: IAutoMovieMotionHumanPose.IRangeShare = {
    type: "jointRange",
    share: 0.9,
    toward: "minimum",
  };
  const open: IAutoMovieMotionHumanPose.IRangeShare =
    side === "right" ? maxShare : minShare;
  const away: IAutoMovieMotionHumanPose.IRangeShare =
    side === "right" ? minShare : maxShare;
  const lungeLegs: IAutoMovieMotionHumanPose.IBodyShape["joints"] = {
    [`${side}LowerLeg`]: { flexion: 90 },
    [`${side}Foot`]: { flexion: 0 },
    [`${other}LowerLeg`]: { flexion: 0 },
  };
  const posture: IAutoMovieMotionHumanPose.IBodyShape =
    kind === "warriorOne"
      ? {
          yaw: 0,
          upright: "chest",
          within: 0.9,
          joints: { ...STRETCH_OVERHEAD_ARMS, ...lungeLegs },
        }
      : kind === "warriorTwo"
        ? {
            upright: "chest",
            within: 0.9,
            joints: {
              leftUpperArm: [0, 90, 0],
              rightUpperArm: [0, 90, 0],
              leftLowerArm: [0, 0, 0],
              rightLowerArm: [0, 0, 0],
              ...lungeLegs,
              [`${side}UpperLeg`]: { twist: maxShare },
              spine: { twist: open },
              chest: { twist: open },
              neck: { twist: away },
              head: { twist: away },
            },
          }
        : kind === "triangle"
          ? {
              within: 0.9,
              joints: {
                leftUpperArm: [0, 90, 0],
                rightUpperArm: [0, 90, 0],
                leftLowerArm: [0, 0, 0],
                rightLowerArm: [0, 0, 0],
                [`${side}UpperLeg`]: { abduction: maxShare, twist: maxShare },
                [`${side}LowerLeg`]: { flexion: 0 },
                [`${other}LowerLeg`]: { flexion: 0 },
                [`${other}Foot`]: { flexion: maxShare },
                spine: { abduction: open, twist: open },
                chest: { abduction: open, twist: open },
                neck: { twist: open },
                head: { twist: open },
              },
            }
          : {
              within: 0.9,
              joints: {
                ...STRETCH_STOOD.joints,
                [`${side}LowerLeg`]: { flexion: 0 },
                [`${side}Foot`]: { flexion: maxShare },
                [`${other}Foot`]: { flexion: 0 },
              },
            };
  const backTarget = {
    kind: "point" as const,
    at: { x: moving === "left" ? 0.12 : -0.12, y: 0, z: -0.75 },
    frame: "performer" as const,
  };
  return act("support", {
    stances: [
      {
        contacts: [
          { part: plantedPart, kind: "bear" },
          { part: movingPart, kind: "bear", target: backTarget, step: true, lift: 0.06 },
        ],
        duration: 0.8,
        prefer: STRETCH_ASTRIDE,
      },
      {
        contacts: [
          { part: plantedPart, kind: "bear" },
          { part: movingPart, kind: "bear" },
        ],
        duration: 0.7,
        prefer: posture,
      },
      {
        contacts: [
          { part: plantedPart, kind: "bear" },
          { part: movingPart, kind: "bear" },
        ],
        duration: hold,
        prefer: posture,
      },
      {
        contacts: [
          { part: plantedPart, kind: "bear" },
          { part: movingPart, kind: "bear" },
        ],
        duration: 0.7,
        prefer: STRETCH_ASTRIDE,
      },
      {
        contacts: [
          { part: plantedPart, kind: "bear" },
          { part: movingPart, kind: "bear", step: true, lift: 0.06 },
        ],
        duration: 0.8,
        prefer: STRETCH_STOOD,
      },
    ],
    ends: { kind: "standing" },
  });
}

function treePose(hold: number): SceneBuild.Action {
  return act("drillDrill", {
    kind: "treePose",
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
          flexion: 45,
          abduction: { type: "jointRange", share: 0.9, toward: "maximum" },
        },
        rightLowerLeg: { flexion: 90 },
        rightFoot: [0, 0, 0],
        leftUpperArm: [20, 0, 0],
        rightUpperArm: [20, 0, 0],
        leftLowerArm: [110, 0, 0],
        rightLowerArm: [110, 0, 0],
      },
    },
  });
}

function quadStretch(side: AutoMovieHumanSide, hold: number): SceneBuild.Action {
  return act("drillDrill", {
    kind: "quadStretch",
    side,
    count: 1,
    enter: 0.3,
    reach: 1.5,
    hold,
    return: 1.5,
    release: 0.3,
    effort: {
      joints: {
        [`${side}UpperLeg`]: {
          flexion: { type: "jointRange", share: 0.9, toward: "minimum" },
        },
        [`${side}LowerLeg`]: [130, 0, 0],
        [`${side}UpperArm`]: [-45, 0, 0],
        [`${side}LowerArm`]: [45, 0, 0],
      },
    },
  });
}

function shoulderStretch(side: AutoMovieHumanSide, hold: number): SceneBuild.Action {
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

function overheadSideStretch(side: AutoMovieHumanSide, hold: number): SceneBuild.Action {
  return act("stretch", {
    kind: "overheadSide",
    side,
    share: 0.9,
    shoulder: 170,
    elbow: 15,
    enter: 1.5,
    hold,
    release: 1.5,
  });
}

const HOOK_REST: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: -90,
  joints: {
    leftUpperLeg: { flexion: 55 },
    rightUpperLeg: { flexion: 55 },
    leftLowerLeg: { flexion: 110 },
    rightLowerLeg: { flexion: 110 },
  },
};

const CRUNCH_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  ...HOOK_REST,
  joints: {
    ...HOOK_REST.joints,
    spine: { flexion: 25 },
    chest: { flexion: 20 },
    neck: { flexion: 25 },
    leftUpperArm: { flexion: 45, abduction: 10 },
    rightUpperArm: { flexion: 45, abduction: 10 },
    leftLowerArm: { flexion: 5 },
    rightLowerArm: { flexion: 5 },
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

const QUADRUPED_REST: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: 90,
  joints: {
    leftUpperArm: { flexion: 90 },
    rightUpperArm: { flexion: 90 },
    leftUpperLeg: { flexion: 90 },
    rightUpperLeg: { flexion: 90 },
    leftLowerLeg: { flexion: 90 },
    rightLowerLeg: { flexion: 90 },
  },
};

const BIRD_DOG_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  ...QUADRUPED_REST,
  joints: {
    ...QUADRUPED_REST.joints,
    rightUpperArm: { flexion: 175 },
    rightLowerArm: { flexion: 0 },
    leftUpperLeg: { flexion: 0 },
    leftLowerLeg: { flexion: 0 },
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

const BRIDGE_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: -110,
  joints: {
    leftUpperLeg: { flexion: 0 },
    rightUpperLeg: { flexion: 0 },
    leftLowerLeg: { flexion: 110 },
    rightLowerLeg: { flexion: 110 },
  },
};

const PLANK_REST: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: 75,
  joints: {
    leftUpperArm: { flexion: 80 },
    rightUpperArm: { flexion: 80 },
    leftLowerArm: { flexion: 0 },
    rightLowerArm: { flexion: 0 },
  },
};

const CLIMBER_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  ...PLANK_REST,
  joints: {
    ...PLANK_REST.joints,
    leftUpperLeg: { flexion: 100 },
    leftLowerLeg: { flexion: 100 },
  },
};

const MAT_EXIT: AutoMovieMotionHumanMat.IExit = {
  stepIn: 0.4,
  crouch: 0.4,
  stand: 0.5,
};

const HEAD: IAutoMovieMotionFrameTarget = { type: "link", link: "head" };

function boxingGlove(
  side: AutoMovieHumanSide,
  leads: boolean,
): AutoMovieMotionHumanGuard.IGlove {
  const ear: IAutoMovieMotionFrameTarget = {
    type: "site",
    site: side === "left" ? "earLeft" : "earRight",
  };
  const jaw: IAutoMovieMotionFrameTarget = {
    type: "site",
    site: side === "left" ? "jawLeft" : "jawRight",
  };
  const shoulder: IAutoMovieMotionFrameTarget = {
    type: "link",
    link: `${side}UpperArm`,
  };
  const outward: 1 | -1 = side === "left" ? 1 : -1;
  return {
    fist: {
      type: "proportional",
      of: HEAD,
      axes: "heading",
      x: {
        from: ear,
        shares: { forearmRadius: (leads ? -0.5 : 0.5) * outward },
      },
      y: { from: { type: "between", a: ear, b: jaw } },
      z: { from: jaw, shares: { forearmRadius: 1.5, forearm: 0.25 } },
    },
    elbow: {
      type: "proportional",
      of: HEAD,
      axes: "heading",
      x: { from: shoulder },
      y: { from: shoulder, shares: { upperArm: -0.8 } },
      z: { from: shoulder, shares: { upperArm: 0.5 } },
    },
  };
}

const BOXING_GLOVES: Readonly<
  Record<
    AutoMovieHumanSide,
    { lead: AutoMovieMotionHumanGuard.IGlove; rear: AutoMovieMotionHumanGuard.IGlove }
  >
> = {
  left: {
    lead: boxingGlove("left", true),
    rear: boxingGlove("right", false),
  },
  right: {
    lead: boxingGlove("right", true),
    rear: boxingGlove("left", false),
  },
};

function guardFoot(
  lead: AutoMovieHumanSide,
  side: AutoMovieHumanSide,
): IAutoMovieMotionFrameTarget {
  const leads: boolean = side === lead;
  const toe: number = leads ? 15 : 45;
  return {
    type: "proportional",
    of: { type: "root" },
    axes: "stance",
    x: { shares: { hipHalfWidth: side === "left" ? 1 : -1 } },
    z: { shares: { shoulderHalfWidth: leads ? 0.9 : -0.9 } },
    yaw: lead === "left" ? -toe : toe,
  };
}

const GUARD_TARGETS: Readonly<
  Record<AutoMovieHumanSide, AutoMovieMotionHumanGuard.IStance>
> = {
  left: {
    lead: guardFoot("left", "left"),
    rear: guardFoot("left", "right"),
    turn: -30,
  },
  right: {
    lead: guardFoot("right", "right"),
    rear: guardFoot("right", "left"),
    turn: 30,
  },
};

function boxingGuard(hold: number): SceneBuild.Action {
  return act("strikeGuard", {
    lead: "left",
    targets: GUARD_TARGETS,
    gloves: BOXING_GLOVES,
    depth: { type: "knee", degrees: 15 },
    tuck: 10,
    rearSeconds: 0.3,
    leadSeconds: 0.3,
    hold,
  });
}

function placeByHip(
  side: AutoMovieHumanSide,
  ahead: IAutoMovieMotionFrameTargetProportional.IDistance["shares"],
  up?: IAutoMovieMotionFrameTargetProportional.IDistance["shares"],
): IAutoMovieMotionFrameTarget {
  const joint: IAutoMovieMotionFrameTarget = {
    type: "link",
    link: `${side}UpperLeg`,
  };
  return {
    type: "proportional",
    of: {
      type: "proportional",
      of: { type: "root" },
      axes: "heading",
      x: { from: joint },
      y: { from: joint },
      z: { from: joint },
    },
    ...(up === undefined ? {} : { y: { shares: up } }),
    z: { shares: ahead },
  };
}

function punchBlow(
  technique: IAutoMovieMotionHumanPunch.Technique,
  hand: "lead" | "rear",
  entity: string,
  site: string,
): AutoMovieMotionHumanStrike.IHandBlow {
  const bend: IAutoMovieMotionHumanReach.IElbow =
    technique === "hook"
      ? { type: "forearmLevel" }
      : technique === "uppercut"
        ? AutoMovieMotionHumanBend.arm(hand === "lead" ? "left" : "right", "hips", 0, 0)
        : { type: "strain" };
  const through =
    technique === "hook"
      ? { x: hand === "lead" ? -1 : 1, y: -0.25, z: 0 }
      : technique === "uppercut"
        ? { x: 0, y: -0.4, z: 0.9 }
        : { x: 0, y: -1, z: 0 };
  return {
    target: { type: "site", entity, site },
    outcome: { type: "stop" },
    lead: "left",
    gloves: BOXING_GLOVES,
    bend,
    speed: 5.5,
    through,
    windup: { bend },
    preparation: 0.06,
    delivery: 0.25,
    followSeconds: 0.04,
    recovery: 0.35,
    follow: 0.04,
    body: { type: "entered", props: {} },
    tracking: "corrected",
    recourse: ["step"],
    telegraph: technique === "straight" && hand === "lead" ? 0.4 : 0.6,
  };
}

function kickBlow(
  technique: "round" | "push",
  leg: "lead" | "rear",
  entity: string,
  site: string,
): AutoMovieMotionHumanStrike.IBlow {
  const round: boolean = technique === "round";
  const side: AutoMovieHumanSide = leg === "lead" ? "left" : "right";
  const knee: IAutoMovieMotionFrameTarget = placeByHip(side, { thigh: 1 });
  return {
    target: { type: "site", entity, site },
    outcome: { type: "stop" },
    lead: "left",
    speed: round ? 10 : 8,
    through: { x: 0, y: -1, z: 0 },
    ...(round
      ? {}
      : {
          impact: 0.8,
          bend: {
            type: "pole",
            target: placeByHip(side, { thigh: 1 }, { thigh: 1 }),
          },
        }),
    windup: {
      target: placeByHip(side, { thigh: 1 }, { shank: round ? -0.7 : -1 }),
      bend: { type: "pole", target: knee },
    },
    preparation: round ? 0.22 : 0.2,
    delivery: round ? 0.11 : 0.13,
    followSeconds: 0.05,
    recovery: 0.65,
    follow: 0.05,
    body: { type: "entered", props: {} },
    telegraph: round ? 1 : 0.8,
  };
}

/**
 * Airborne jumping-jack hops (`count` of them): each 4 cm hop (`0.18` s
 * flight) opens into `jumpingJackBout`'s overhead/abducted shape and lands
 * smoothly. True two-hop wide-stance landing bounce awaits a retained
 * `AutoMovieMotionHumanWorkout.exercise` `"jumpingJack"` template.
 */
function jumpingJacks(count: number): SceneBuild.Action[] {
  const actions: SceneBuild.Action[] = [];
  for (let i: number = 0; i < count; i++) {
    actions.push(
      act("salto", {
        somersaults: 0,
        apex: 0.04,
        push: 0.15,
        depth: 20,
        shape: { both: { spread: 12, raise: 170, elbow: 10 } },
      }),
      act("land", { recover: 0.15, depth: 20 }),
    );
  }
  return actions;
}

const DRILL_REST_ARMS: IAutoMovieMotionHumanPose.IBodyShape = {
  joints: {
    leftUpperArm: { abduction: 10 },
    rightUpperArm: { abduction: 10 },
    leftLowerArm: { flexion: 60 },
    rightLowerArm: { flexion: 60 },
  },
};

function highKneesDrill(count: number): SceneBuild.Action {
  const stances: IAutoMovieMotionHumanSupport.IStance[] = [];
  for (let i: number = 0; i < count; i++) {
    const leg: AutoMovieHumanSide = i % 2 === 0 ? "right" : "left";
    const stance: AutoMovieHumanSide = leg === "right" ? "left" : "right";
    stances.push(
      {
        contacts: [{ part: stance === "left" ? "leftFoot" : "rightFoot", kind: "bear" }],
        free: [leg === "left" ? "leftFoot" : "rightFoot"],
        duration: 0.6,
        prefer: {
          joints: {
            [`${leg}UpperLeg`]: { flexion: 90 },
            [`${leg}LowerLeg`]: { flexion: 90 },
            [`${leg}Foot`]: { flexion: -15 },
            [`${leg}UpperArm`]: { flexion: -30, abduction: 10 },
            [`${stance}UpperArm`]: { flexion: 45, abduction: 10 },
            leftLowerArm: { flexion: 90 },
            rightLowerArm: { flexion: 90 },
          },
        },
      },
      {
        contacts: BOTH_FEET,
        duration: 0.6,
        prefer: DRILL_REST_ARMS,
      },
    );
  }
  return act("support", { stances, ends: { kind: "standing" } });
}

/** The gym scenes composed from the workout rows and the gym archetypes of #3392. */
export const SCENES_GYM: readonly IScene[] = [
  scene(
    {
      id: "gym-floor",
      title: "Gym floor",
      summary:
        "Six people lift mimed weights: squats, deadlifts, swings, pull-ups, dips and a carry.",
      setting: "gym",
      roles: {
        ada: "squat",
        bo: "deadlift",
        cy: "kettlebell",
        di: "pull-ups",
        ed: "dips",
        fe: "farmer's walk",
      },
      needs: [],
      skill: "elite",
      featured: 8,
    },
    "gym",
    [
      person("ada", "m2", -3, 0, 0, [
        standingWorkout("backSquat", 3, BACK_SQUAT_EFFORT, {
          rest: BACK_SQUAT_REST,
          tempo: { eccentricDuration: 1.8, bottomPauseDuration: 0, concentricDuration: 1.2 },
        }),
        standingWorkout("overheadPress", 1, PRESS_EFFORT, {
          rest: PRESS_REST,
          tempo: { eccentricDuration: 1, bottomPauseDuration: 0, concentricDuration: 1 },
        }),
      ]),
      person("bo", "f1", -1.8, 0, 0, [
        standingWorkout("deadlift", 4, DEADLIFT_EFFORT, {
          tempo: { eccentricDuration: 1.5, bottomPauseDuration: 0, concentricDuration: 1.2 },
        }),
        standingWorkout("romanianDeadlift", 1, RDL_EFFORT, {
          rest: RDL_REST,
          tempo: { eccentricDuration: 1.8, bottomPauseDuration: 0, concentricDuration: 1.2 },
        }),
      ]),
      person("cy", "m1", -0.6, 0, 0, [
        standingWorkout("kettlebellSwing", 5, SWING_EFFORT, {
          rest: SWING_REST,
          tempo: { eccentricDuration: 0.4, bottomPauseDuration: 0, concentricDuration: 0.5 },
        }),
        standingWorkout("gobletSquat", 1, GOBLET_SQUAT_EFFORT, {
          rest: GOBLET_SQUAT_REST,
          tempo: { eccentricDuration: 1.8, bottomPauseDuration: 0, concentricDuration: 1.2 },
        }),
        standingWorkout("kettlebellSwing", 3, SWING_EFFORT, {
          rest: SWING_REST,
          tempo: { eccentricDuration: 0.4, bottomPauseDuration: 0, concentricDuration: 0.5 },
        }),
      ]),
      person("di", "f2", 0.6, 0, 0, [
        act("pullUp", {
          bar: { type: "site", entity: "pullBar", site: "bar" },
          width: 0.6,
          grip: "overhand",
          count: 3,
          mount: { reach: 0.4, lift: 0.3 },
          out: 0.8,
          back: 0.7,
          shoulder: 135,
          elbow: 110,
          spread: 45,
        }),
        act("hangingKneeRaise", {
          bar: { type: "site", entity: "pullBar", site: "bar" },
          width: 0.6,
          count: 2,
          out: 0.5,
          back: 0.5,
          knee: 90,
          exit: { land: 0.4, release: 0.3 },
        }),
      ]),
      person("ed", "m1", 1.8, 0, 0, [
        act("dip", {
          left: { type: "site", entity: "dips", site: "barLeft" },
          right: { type: "site", entity: "dips", site: "barRight" },
          count: 4,
          mount: { reach: 0.3, lift: 0.3 },
          out: 0.6,
          back: 0.6,
          pitch: 15,
        }),
        act("supportedKneeRaise", {
          left: { type: "site", entity: "dips", site: "barLeft" },
          right: { type: "site", entity: "dips", site: "barRight" },
          count: 1,
          out: 0.5,
          back: 0.5,
          knee: 90,
          exit: { land: 0.3, release: 0.3 },
        }),
      ]),
      person("fe", "m2", 3, -1, 0, [
        // A mimed farmer's walk: the arms hang still a little off the sides
        // under the loads, on shortened steps.
        act("walk", { to: SceneBuild.to(3, 2), armSwing: 0, elbows: 8, stride: 0.85 }),
        act("walk", { to: SceneBuild.to(3, -1), armSwing: 0, elbows: 8, stride: 0.85 }),
        standingWorkout("calfRaise", 2, CALF_RAISE_EFFORT, {
          tempo: { eccentricDuration: 0.6, bottomPauseDuration: 0.3, concentricDuration: 0.8 },
        }),
      ]),
    ],
    [
      // Low enough for the shorter lifter to take from her toes.
      {
        ...object("pullBar", "createPullUpBar", "gym", 0.6, 0, 0, 0, {
          height: 2, length: 1.15, diameter: 0.031, upright: 0.03, mass: 27.5,
        }),
        fixed: true,
      },
      {
        ...object("dips", "createParallelBars", "dipStation", 1.8, 0, 0, 0, {
          spacing: 0.55, upright: 0.025, mass: 30, height: 1.3, diameter: 0.04, length: 0.6, posts: 0.4,
        }),
        fixed: true,
      },
    ],
  ),
  scene(
    {
      id: "yoga-class",
      title: "Yoga class",
      summary:
        "Four students follow a teacher through warrior one, warrior two, triangle and tree.",
      setting: "gym",
      roles: {
        tea: "teacher",
        s1: "student",
        s2: "student",
        s3: "student",
        s4: "student",
      },
      needs: [],
    },
    "yoga",
    [
      person("tea", "f1", 0, 2.4, 180, [
        act("stand", { hold: 0.8 }),
        splitStretch("warriorOne", 0.8),
        splitStretch("warriorTwo", 0.8),
        splitStretch("triangle", 0.8),
        treePose(1),
      ]),
      ...[-1.5, -0.5, 0.5, 1.5].map(
        (x: number, i: number): SceneBuild.Performer =>
          person(
            `s${i + 1}`,
            ["m1", "f2", "m2", "f1"][i]!,
            x,
            0,
            0,
            [
              act("stand", { hold: 1 }),
              splitStretch("warriorOne", 0.8),
              splitStretch("warriorTwo", 0.8),
              splitStretch("triangle", 0.8),
              treePose(1),
            ],
            i % 2 === 0 ? "amateur" : "novice",
          ),
      ),
    ],
  ),
  scene(
    {
      id: "core-class",
      title: "Core class",
      summary:
        "Four people chain two core moves each on the floor, from crunches to mountain climbers.",
      setting: "gym",
      roles: { gi: "member", ha: "member", io: "member", ju: "member" },
      needs: [],
    },
    "core",
    [
      person("gi", "f1", -1.5, 0, 0, [
        act("crunch", {
          count: 2,
          enter: 0.8,
          out: 0.5,
          back: 0.5,
          reset: 0.2,
          hold: 0.3,
          rest: HOOK_REST,
          effort: CRUNCH_EFFORT,
        }),
        act("bicycleCrunch", {
          count: 4,
          enter: 0.3,
          out: 0.4,
          back: 0.4,
          reset: 0.2,
          hold: 0.2,
          recover: 0.8,
          rest: HOOK_REST,
          effort: BICYCLE_EFFORT,
        }),
      ]),
      person("ha", "m1", -0.5, 0, 0, [
        act("birdDog", {
          count: 2,
          enter: 0.8,
          out: 0.5,
          back: 0.5,
          reset: 0.2,
          hold: 0.3,
          rest: QUADRUPED_REST,
          effort: BIRD_DOG_EFFORT,
        }),
        act("plank", {
          lead: "right",
          palms: 0.4,
          stepBack: 0.4,
          plank: 0.3,
          footLift: 0.08,
          hold: 3,
          exit: MAT_EXIT,
        }),
      ]),
      person("io", "f2", 0.5, 0, 0, [
        act("russianTwist", {
          count: 6,
          enter: 0.8,
          out: 0.35,
          back: 0.35,
          reset: 0.15,
          hold: 0.2,
          rest: V_SIT_REST,
          effort: TWIST_EFFORT,
        }),
        act("sidePlank", {
          lead: "right",
          side: "right",
          palms: 0.4,
          stepBack: 0.4,
          plank: 0.3,
          footLift: 0.08,
          turn: 0.5,
          hold: 1.5,
          return: 0.5,
          exit: MAT_EXIT,
        }),
      ]),
      person("ju", "m2", 1.5, 0, 0, [
        act("gluteBridge", {
          count: 2,
          enter: 0.8,
          out: 0.5,
          back: 0.5,
          reset: 0.2,
          hold: 0.3,
          rest: HOOK_REST,
          effort: BRIDGE_EFFORT,
        }),
        act("mountainClimber", {
          count: 6,
          enter: 0.4,
          out: 0.25,
          back: 0.25,
          reset: 0.1,
          hold: 0,
          recover: 0.8,
          rest: PLANK_REST,
          effort: CLIMBER_EFFORT,
        }),
      ]),
    ],
  ),
  scene(
    {
      id: "stretching-circle",
      title: "Stretching circle",
      summary:
        "Four runners in a circle cool down, each through their own set of stretches.",
      setting: "gym",
      roles: { ka: "runner", lo: "runner", mi: "runner", no: "runner" },
      needs: [],
    },
    "stretch",
    [
      person("ka", "f1", 0, 0, 0, [
        quadStretch("left", 1.2),
        quadStretch("right", 1.2),
        splitStretch("calf", 1),
        standingWorkout("legSwings", 2, LEG_SWING_EFFORT, {
          side: "right",
          tempo: { eccentricDuration: 0.4, bottomPauseDuration: 0, concentricDuration: 0.5 },
        }),
      ]),
      person("lo", "m1", 1.4, 1.4, 270, [
        standingWorkout("legSwings", 2, LEG_SWING_EFFORT, {
          side: "right",
          tempo: { eccentricDuration: 0.4, bottomPauseDuration: 0, concentricDuration: 0.5 },
        }),
        act("stand", { hold: 0.3 }),
        standingWorkout("chestStretch", 1, CHEST_STRETCH_EFFORT, {
          tempo: { eccentricDuration: 1.5, bottomPauseDuration: 1, concentricDuration: 1.5 },
        }),
        overheadSideStretch("right", 1.2),
        standingWorkout("tricepsStretch", 1, TRICEPS_STRETCH_EFFORT, {
          tempo: { eccentricDuration: 1.5, bottomPauseDuration: 1, concentricDuration: 1.5 },
        }),
      ]),
      person("mi", "f2", 0, 2.8, 180, [
        shoulderStretch("right", 1.2),
        shoulderStretch("left", 1.2),
        standingWorkout("armCircles", 2, ARM_CIRCLE_EFFORT, {
          rest: ARM_CIRCLE_REST,
          tempo: { eccentricDuration: 0.7, bottomPauseDuration: 0, concentricDuration: 0.7 },
        }),
        act("stretch", {
          kind: "neckSide",
          side: "right",
          share: 0.9,
          enter: 1.5,
          hold: 0.6,
          release: 1.5,
        }),
      ]),
      person("no", "m2", -1.4, 1.4, 90, [
        overheadSideStretch("right", 1.2),
        overheadSideStretch("left", 1.2),
        splitStretch("calf", 0.6),
        standingWorkout("armCircles", 2, ARM_CIRCLE_EFFORT, {
          rest: ARM_CIRCLE_REST,
          tempo: { eccentricDuration: 0.7, bottomPauseDuration: 0, concentricDuration: 0.7 },
        }),
      ]),
    ],
  ),
  scene(
    {
      id: "boxing-class",
      title: "Boxing class",
      summary:
        "A coach and three members drill against each other: the coach throws a jab and a cross, comes back to guard and front-kicks; the members throw a jab, a cross, a lead hook, an uppercut and a round kick; then the whole class finishes together with jumping jacks and high knees.",
      setting: "gym",
      roles: { coa: "coach", m1: "member", m2: "member", m3: "member" },
      needs: [],
      skill: "novice",
    },
    "boxing",
    [
      person("coa", "m2", 0, 1.0, 180, [
        act("jab", punchBlow("straight", "lead", "m2", "face")),
        act("cross", punchBlow("straight", "rear", "m2", "face")),
        boxingGuard(1),
        act("kick", { technique: "push", leg: "lead", ...kickBlow("push", "lead", "m2", "abdomen") }),
        boxingGuard(0.6),
        ...jumpingJacks(4),
        highKneesDrill(4),
      ]),
      ...[-40, 0, 40].map(
        (angle: number, i: number): SceneBuild.Performer => {
          const radius: number = i === 2 ? 0.72 : 0.74;
          const yaw: number = i === 2 ? -46 : -angle;
          return person(
            `m${i + 1}`,
            ["f1", "m1", "f2"][i]!,
            radius * Math.sin((angle * Math.PI) / 180),
            1 - radius * Math.cos((angle * Math.PI) / 180),
            yaw,
            [
              act("jab", punchBlow("straight", "lead", "coa", "face")),
              act("cross", punchBlow("straight", "rear", "coa", "face")),
              act("leadHook", punchBlow("hook", "lead", "coa", "jawRight")),
              act("rearUppercut", punchBlow("uppercut", "rear", "coa", "chin")),
              act("roundKick", kickBlow("round", "rear", "coa", "ribsLeft")),
              ...jumpingJacks(4),
              highKneesDrill(4),
            ],
          );
        },
      ),
    ],
  ),
];
