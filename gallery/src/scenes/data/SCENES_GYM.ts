import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanPose,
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
    leftLowerLeg: { flexion: 25 },
    rightLowerLeg: { flexion: 25 },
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

const SWING_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: 35,
  joints: {
    leftUpperArm: { flexion: 90 },
    rightUpperArm: { flexion: 90 },
    leftUpperLeg: { flexion: 40 },
    rightUpperLeg: { flexion: 40 },
    leftLowerLeg: { flexion: 30 },
    rightLowerLeg: { flexion: 30 },
  },
};

const CALF_RAISE_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  joints: {
    leftFoot: { flexion: -30 },
    rightFoot: { flexion: -30 },
  },
};

const LEG_SWING_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  joints: {
    rightUpperLeg: { flexion: 55 },
    rightLowerLeg: { flexion: 10 },
  },
};

const ARM_CIRCLE_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  joints: {
    leftUpperArm: { flexion: 165, abduction: 20 },
    rightUpperArm: { flexion: 165, abduction: 20 },
  },
};

const CHEST_STRETCH_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  joints: {
    leftUpperArm: { flexion: -30, abduction: 45 },
    rightUpperArm: { flexion: -30, abduction: 45 },
    leftLowerArm: { flexion: 20 },
    rightLowerArm: { flexion: 20 },
  },
};

const TRICEPS_STRETCH_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  joints: {
    rightUpperArm: { flexion: 165 },
    rightLowerArm: { flexion: 135 },
    leftUpperArm: { flexion: 155 },
    leftLowerArm: { flexion: 80 },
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

function splitHold(
  hold: number,
  posture: IAutoMovieMotionHumanPose.IBodyShape,
): SceneBuild.Action {
  return act("martialArt", {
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
    ready: { posture },
    hold,
    exit: 0.45,
    settle: 0.35,
    hands: "flat",
  });
}

const WARRIOR_ONE_POSE: IAutoMovieMotionHumanPose.IBodyShape = {
  joints: {
    rightUpperLeg: { flexion: 75 },
    rightLowerLeg: { flexion: 80 },
    leftUpperLeg: { flexion: -15 },
    leftUpperArm: { flexion: 170 },
    rightUpperArm: { flexion: 170 },
  },
};

const WARRIOR_TWO_POSE: IAutoMovieMotionHumanPose.IBodyShape = {
  joints: {
    rightUpperLeg: { flexion: 75 },
    rightLowerLeg: { flexion: 80 },
    spine: { twist: -35 },
    leftUpperArm: { abduction: 90 },
    rightUpperArm: { abduction: 90 },
  },
};

const TRIANGLE_POSE: IAutoMovieMotionHumanPose.IBodyShape = {
  joints: {
    spine: { abduction: 35, twist: -30 },
    chest: { abduction: 25 },
    leftUpperArm: { abduction: 90 },
    rightUpperArm: { abduction: 90 },
  },
};

const CALF_STRETCH_POSE: IAutoMovieMotionHumanPose.IBodyShape = {
  pitch: 12,
  joints: {
    rightUpperLeg: { flexion: 35 },
    rightLowerLeg: { flexion: 40 },
    leftFoot: { flexion: 20 },
  },
};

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
        rightUpperLeg: { flexion: 40, abduction: 50, twist: 50 },
        rightLowerLeg: { flexion: 140 },
        rightFoot: { flexion: -10 },
        leftUpperArm: { flexion: 175, abduction: 5 },
        rightUpperArm: { flexion: 175, abduction: 5 },
        leftLowerArm: { flexion: 5 },
        rightLowerArm: { flexion: 5 },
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
    reach: 1.2,
    hold,
    return: 1.2,
    release: 0.3,
    effort: {
      joints: {
        [`${side}UpperLeg`]: { flexion: -5 },
        [`${side}LowerLeg`]: { flexion: 135 },
        [`${side}Foot`]: { flexion: -30 },
        [`${side}UpperArm`]: { flexion: -30, abduction: 10 },
        [`${side}LowerArm`]: { flexion: 30 },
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
    reach: 1.2,
    hold,
    return: 1.2,
    release: 0.3,
    effort: {
      joints: {
        [`${side}UpperArm`]: { flexion: 90, abduction: -30 },
        [`${side}LowerArm`]: { flexion: 5 },
        [`${other}UpperArm`]: { flexion: 60 },
        [`${other}LowerArm`]: { flexion: 100 },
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

function handBlow(
  entity: string,
  site: string,
): AutoMovieMotionHumanStrike.IHandBlow {
  return {
    target: { type: "site", entity, site },
    outcome: { type: "land" },
    lead: "left",
    gloves: BOXING_GLOVES,
    bend: { type: "preset", preset: "forward" },
    speed: 6,
    through: { x: 0, y: 0, z: 1 },
    windup: {},
    preparation: 0.15,
    delivery: 0.18,
    followSeconds: 0.08,
    recovery: 0.25,
    follow: 0.08,
    body: { type: "entered", props: {} },
  };
}

function kickBlow(
  entity: string,
  site: string,
): AutoMovieMotionHumanStrike.IBlow {
  return {
    target: { type: "site", entity, site },
    outcome: { type: "land" },
    lead: "left",
    speed: 8,
    through: { x: 0, y: 0, z: 1 },
    windup: {},
    preparation: 0.2,
    delivery: 0.22,
    followSeconds: 0.1,
    recovery: 0.3,
    follow: 0.1,
    body: { type: "entered", props: {} },
  };
}

function jumpingJacks(count: number): SceneBuild.Action {
  return act("workout", {
    kind: "calfRaise",
    count,
    tempo: {
      eccentricDuration: 0.3,
      bottomPauseDuration: 0,
      concentricDuration: 0.3,
    },
    pause: 0,
    effort: {
      joints: {
        leftUpperArm: { abduction: 170 },
        rightUpperArm: { abduction: 170 },
        leftUpperLeg: { abduction: 15 },
        rightUpperLeg: { abduction: 15 },
      },
    },
    rest: "entered",
  });
}

function highKneesDrill(count: number): SceneBuild.Action {
  return act("drillDrill", {
    kind: "kneeRaise",
    side: "right",
    count,
    enter: 0.2,
    reach: 0.6,
    hold: 0,
    return: 0.6,
    release: 0.2,
    effort: {
      joints: {
        rightUpperLeg: { flexion: 90 },
        rightLowerLeg: { flexion: 90 },
      },
    },
  });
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
        standingWorkout("backSquat", 3, SQUAT_EFFORT),
        standingWorkout("overheadPress", 1, PRESS_EFFORT),
      ]),
      person("bo", "f1", -1.8, 0, 0, [
        standingWorkout("deadlift", 4, HINGE_EFFORT),
        standingWorkout("romanianDeadlift", 1, HINGE_EFFORT),
      ]),
      person("cy", "m1", -0.6, 0, 0, [
        standingWorkout("kettlebellSwing", 5, SWING_EFFORT, { tempo: FAST_TEMPO, pause: 0.1 }),
        standingWorkout("gobletSquat", 1, SQUAT_EFFORT),
        standingWorkout("kettlebellSwing", 3, SWING_EFFORT, { tempo: FAST_TEMPO, pause: 0.1 }),
      ]),
      person("di", "f2", 0.6, 0, 0, [
        act("pullUp", {
          bar: { type: "site", entity: "pullBar", site: "bar" },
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
        standingWorkout("calfRaise", 2, CALF_RAISE_EFFORT, { tempo: FAST_TEMPO }),
      ]),
    ],
    [
      // Low enough for the shorter lifter to take from her toes.
      object("pullBar", "createPullUpBar", "gym", 0.6, 0, 0, 0, { height: 2 }),
      object("dips", "createParallelBars", "dipStation", 1.8, 0),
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
        splitHold(0.8, WARRIOR_ONE_POSE),
        splitHold(0.8, WARRIOR_TWO_POSE),
        splitHold(0.8, TRIANGLE_POSE),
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
              splitHold(0.8, WARRIOR_ONE_POSE),
              splitHold(0.8, WARRIOR_TWO_POSE),
              splitHold(0.8, TRIANGLE_POSE),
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
        splitHold(1, CALF_STRETCH_POSE),
        standingWorkout("legSwings", 2, LEG_SWING_EFFORT, {
          side: "right",
          tempo: FAST_TEMPO,
          pause: 0,
        }),
      ]),
      person("lo", "m1", 1.4, 1.4, 270, [
        standingWorkout("legSwings", 2, LEG_SWING_EFFORT, {
          side: "right",
          tempo: FAST_TEMPO,
          pause: 0,
        }),
        act("stand", { hold: 0.3 }),
        standingWorkout("chestStretch", 1, CHEST_STRETCH_EFFORT, {
          tempo: { eccentricDuration: 0.8, bottomPauseDuration: 1, concentricDuration: 0.8 },
          pause: 0,
        }),
        overheadSideStretch("right", 1.2),
        standingWorkout("tricepsStretch", 1, TRICEPS_STRETCH_EFFORT, {
          tempo: { eccentricDuration: 0.8, bottomPauseDuration: 1, concentricDuration: 0.8 },
          pause: 0,
        }),
      ]),
      person("mi", "f2", 0, 2.8, 180, [
        shoulderStretch("right", 1.2),
        shoulderStretch("left", 1.2),
        standingWorkout("armCircles", 2, ARM_CIRCLE_EFFORT, {
          tempo: FAST_TEMPO,
          pause: 0,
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
        splitHold(0.6, CALF_STRETCH_POSE),
        standingWorkout("armCircles", 2, ARM_CIRCLE_EFFORT, {
          tempo: FAST_TEMPO,
          pause: 0,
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
        act("jab", handBlow("m2", "face")),
        act("cross", handBlow("m2", "face")),
        boxingGuard(1),
        act("kick", { technique: "push", leg: "lead", ...kickBlow("m2", "abdomen") }),
        boxingGuard(0.6),
        // The jumping jacks keep the template's own tempo: a 4 cm hop's
        // flights, each 0.3 s on the floor shared between the landing's sink
        // and the next take-off's push.
        jumpingJacks(4),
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
              act("jab", handBlow("coa", "face")),
              act("cross", handBlow("coa", "face")),
              act("leadHook", handBlow("coa", "jawRight")),
              act("rearUppercut", handBlow("coa", "chin")),
              act("roundKick", kickBlow("coa", "ribsLeft")),
              jumpingJacks(4),
              highKneesDrill(4),
            ],
          );
        },
      ),
    ],
  ),
];
