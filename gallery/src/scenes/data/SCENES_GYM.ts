import { AutoMovieMotionHumanBend } from "@automovie/motions";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanPunch,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";
import type {
  AutoMovieMotionHumanGuard,
  AutoMovieMotionHumanMat,
  AutoMovieMotionHumanStrike,
} from "@automovie/motions";

import type { IScene } from "../structures/IScene";
import { MAT_SHAPES } from "./MAT_SHAPES";
import { SceneBuild } from "./SceneBuild";
import { SceneExercise } from "./SceneExercise";

const { act, object, person, scene }: typeof SceneBuild = SceneBuild;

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

const CRUNCH_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  ...MAT_SHAPES.hook,
  joints: {
    ...MAT_SHAPES.hook.joints,
    spine: { flexion: 25 },
    chest: { flexion: 20 },
    neck: { flexion: 25 },
    leftUpperArm: { flexion: 45, abduction: 10 },
    rightUpperArm: { flexion: 45, abduction: 10 },
    leftLowerArm: { flexion: 5 },
    rightLowerArm: { flexion: 5 },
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
        SceneExercise.row("backSquat", 3, [1.8, 0, 1.2]),
        SceneExercise.row("overheadPress", 1, [1, 0, 1]),
      ]),
      person("bo", "f1", -1.8, 0, 0, [
        SceneExercise.row("deadlift", 4, [1.5, 0, 1.2]),
        SceneExercise.row("romanianDeadlift", 1, [1.8, 0, 1.2]),
      ]),
      person("cy", "m1", -0.6, 0, 0, [
        SceneExercise.row("kettlebellSwing", 5, [0.4, 0, 0.5]),
        SceneExercise.row("gobletSquat", 1, [1.8, 0, 1.2]),
        SceneExercise.row("kettlebellSwing", 3, [0.4, 0, 0.5]),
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
        SceneExercise.row("calfRaise", 2, [0.6, 0.3, 0.8]),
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
        SceneExercise.longStance("warriorOne", 0.8),
        SceneExercise.longStance("warriorTwo", 0.8),
        SceneExercise.longStance("triangle", 0.8),
        SceneExercise.tree(1),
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
              SceneExercise.longStance("warriorOne", 0.8),
              SceneExercise.longStance("warriorTwo", 0.8),
              SceneExercise.longStance("triangle", 0.8),
              SceneExercise.tree(1),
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
          rest: MAT_SHAPES.hook,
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
          rest: MAT_SHAPES.hook,
          effort: MAT_SHAPES.bicycle,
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
          rest: MAT_SHAPES.vSit,
          effort: MAT_SHAPES.twist,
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
          rest: MAT_SHAPES.hook,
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
        SceneExercise.stretch("quadStretch", "left", 1.2),
        SceneExercise.stretch("quadStretch", "right", 1.2),
        SceneExercise.calf(1),
        SceneExercise.row("legSwings", 2, [0.4, 0, 0.5], "right"),
      ]),
      person("lo", "m1", 1.4, 1.4, 270, [
        SceneExercise.row("legSwings", 2, [0.4, 0, 0.5], "right"),
        act("stand", { hold: 0.3 }),
        SceneExercise.row("chestStretch", 1, [1.5, 1, 1.5]),
        overheadSideStretch("right", 1.2),
        SceneExercise.row("tricepsStretch", 1, [1.5, 1, 1.5]),
      ]),
      person("mi", "f2", 0, 2.8, 180, [
        SceneExercise.stretch("shoulderStretch", "right", 1.2),
        SceneExercise.stretch("shoulderStretch", "left", 1.2),
        SceneExercise.row("armCircles", 2, [0.7, 0, 0.7]),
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
        SceneExercise.calf(0.6),
        SceneExercise.row("armCircles", 2, [0.7, 0, 0.7]),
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
        SceneExercise.jumpingJacks(4),
        SceneExercise.legs("highKnees", 4, 0.6),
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
              SceneExercise.jumpingJacks(4),
              SceneExercise.legs("highKnees", 4, 0.6),
            ],
          );
        },
      ),
    ],
  ),
];
