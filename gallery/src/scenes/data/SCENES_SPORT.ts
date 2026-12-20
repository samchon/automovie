import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanExerciseKey,
} from "@automovie/interface";
import type {
  AutoMovieMotionHumanFloor,
  AutoMovieMotionHumanSport,
  AutoMovieMotionHumanWorkout,
} from "@automovie/motions";

import type { IScene } from "../structures/IScene";
import { CATCHER_GLOVE } from "./CATCHER_GLOVE";
import { SceneBuild } from "./SceneBuild";
import { SceneTakes } from "./SceneTakes";
import { racketReady, racketSplit } from "./sportAddress";
import { floorTumble } from "./tumblingCourse";

const { person, to }: typeof SceneBuild = SceneBuild;

const UPRIGHT_POSE: IAutoMovieMotionHumanExerciseKey.IKey = {
  yaw: 0,
  pitch: 0,
  roll: 0,
  lift: 0,
  joints: {},
};

const HANDSTAND_FOLDED: IAutoMovieMotionHumanExerciseKey.IKey = {
  pitch: 120,
  roll: 0,
  yaw: 0,
  lift: 0,
  joints: { leftUpperArm: [120, 0, 0], rightUpperArm: [120, 0, 0] },
};

const FLOOR_ROLL: AutoMovieMotionHumanFloor.IRoll = {
  tuck: { trunk: { spine: [30, 0, 0], neck: 25 }, both: { hip: 110, knee: 125 } },
  crouch: 0.8,
  invert: 0.5,
  land: 0.5,
  rise: 1.0,
};

const SPRINT_START: Omit<
  Extract<AutoMovieMotionHumanSport.ISprintStart, { legLength: number; drive?: never }>,
  "hold"
> = {
  front: "left",
  line: { type: "root" },
  frontStep: 0.4,
  rearStep: 0.4,
  raise: 0.5,
  marks: { trunk: { pitch: 60 } },
  set: { trunk: { pitch: 40 } },
  landmarks: {
    frontHip: [{ bone: "leftUpperLeg" }],
    frontKnee: [{ bone: "leftLowerLeg" }],
    frontAnkle: [{ bone: "leftFoot" }],
    frontShoulder: [{ bone: "leftUpperArm" }],
    rearHip: [{ bone: "rightUpperLeg" }],
    rearKnee: [{ bone: "rightLowerLeg" }],
    rearAnkle: [{ bone: "rightFoot" }],
  },
  legLength: 0.9,
};

const DRILL_BALL_STROKE: AutoMovieMotionHumanSport.ITeamStroke = {
  beats: {
    ready: { seconds: 0.35, posture: UPRIGHT_POSE },
    strokeStart: { seconds: 0.25, posture: UPRIGHT_POSE },
    stroke: { seconds: 0.2, posture: UPRIGHT_POSE },
    strokeEnd: { seconds: 0.2, posture: UPRIGHT_POSE },
    relax: { seconds: 0.3, posture: UPRIGHT_POSE },
  },
  recovery: 0.35,
  arms: [],
};

/** High knees in place, `count` drives on a running cadence. */
function highKnees(count: number): SceneBuild.Action {
  return {
    name: "drillDrill",
    params: {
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
    },
  };
}

/**
 * Jumping jacks, `count` of them, on the authored 0.3 s cadence with arms raised
 * overhead and feet pressing onto the balls.
 */
function jumpingJack(count: number): SceneBuild.Action {
  return {
    name: "workout",
    params: {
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
    },
  };
}

/** Two lunges on one side. */
function lunge(side: "left" | "right"): SceneBuild.Action {
  return {
    name: "workout",
    params: {
      kind: "backSquat",
      side,
      count: 2,
      tempo: {
        eccentricDuration: 1,
        bottomPauseDuration: 0,
        concentricDuration: 0.8,
      },
      pause: 0,
      effort: {
        pitch: 10,
        joints: {
          leftUpperLeg: { flexion: side === "left" ? 90 : -15 },
          rightUpperLeg: { flexion: side === "right" ? 90 : -15 },
          leftLowerLeg: { flexion: 90 },
          rightLowerLeg: { flexion: 90 },
        },
      },
      rest: "entered",
    },
  };
}

function plantedBeats(
  count: number,
): readonly [
  AutoMovieMotionHumanWorkout.IBeat,
  ...AutoMovieMotionHumanWorkout.IBeat[],
] {
  const first: AutoMovieMotionHumanWorkout.IBeat = {
    leave: "leave1",
    time: "beat1",
    side: "left",
  };
  const rest: AutoMovieMotionHumanWorkout.IBeat[] = [];
  for (let i = 1; i < count; i++) {
    rest.push({
      leave: `leave${i + 1}`,
      time: `beat${i + 1}`,
      side: i % 2 === 0 ? "left" : "right",
    });
  }
  return [first, ...rest];
}

function stepTarget(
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

function stepPattern(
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
      target: stepTarget(side, dx, dz),
    };
  };
  const first = build(0);
  const rest: AutoMovieMotionHumanWorkout.IStep[] = [];
  for (let i = 1; i < count; i++) rest.push(build(i));
  return [first, ...rest];
}

const STEP_TOUCH_PATTERN = [
  ["left", -0.25, 0],
  ["right", -0.25, 0],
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

function readyRacket(hold: number): AutoMovieMotionHumanSport.IRacket {
  const params = racketReady(hold);
  if (!("address" in params)) {
    throw new Error("racketReady did not return an address position");
  }
  return { ...params, first: "right", hand: "right", lift: 0.05 };
}

/** A composition of people only. */
function scene(
  seed: string,
  performers: SceneBuild.Performer[],
): SceneBuild.Composition {
  return { version: 1, seed, performers, mutuals: [] };
}

const WARM_UP: SceneBuild.Composition = scene("warm-up", [
  person("jo", "m1", -2.4, 0, 0, [
    { name: "run", params: { to: to(-2.4, 4), pace: "jog" } },
    { name: "run", params: { to: to(-2.4, 0.5), pace: "jog" } },
    {
      name: "workout",
      params: {
        kind: "legSwings",
        side: "right",
        count: 4,
        tempo: {
          eccentricDuration: 0.25,
          bottomPauseDuration: 0,
          concentricDuration: 0.25,
        },
        pause: 0,
        effort: { joints: { rightLowerLeg: { flexion: 130 } } },
        rest: "entered",
      },
    },
    highKnees(4),
  ]),
  person("kim", "f1", -0.8, 1.5, 180, [
    {
      name: "drillDrill",
      params: {
        kind: "squat",
        side: "right",
        count: 3,
        enter: 0.4,
        reach: 1.0,
        hold: 0.2,
        return: 0.9,
        release: 0.4,
        effort: {
          pitch: 12,
          joints: {
            leftUpperLeg: { flexion: 95 },
            rightUpperLeg: { flexion: 95 },
            leftLowerLeg: { flexion: 105 },
            rightLowerLeg: { flexion: 105 },
          },
        },
      },
    },
    lunge("left"),
    lunge("right"),
  ]),
  person("lou", "m2", 0.8, 1.5, 180, [
    jumpingJack(4),
    { name: "stand", params: { hold: 0.4 } },
    {
      name: "aerialJump",
      params: {
        apex: 0.25,
        push: 0.4,
        to: {
          type: "world",
          transform: {
            position: to(0.8, 1.1),
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        },
      },
    },
    { name: "land", params: { recover: 0.5 } },
    highKnees(3),
    jumpingJack(3),
  ]),
  person("mo", "f2", 2.4, 1.5, 180, [
    {
      name: "drillDrill",
      params: {
        kind: "quadStretch",
        side: "left",
        count: 1,
        enter: 0.3,
        reach: 1.2,
        hold: 1.5,
        return: 1.2,
        release: 0.3,
        effort: {
          joints: {
            leftUpperLeg: { flexion: -5 },
            leftLowerLeg: { flexion: 135 },
            leftFoot: { flexion: -30 },
            leftUpperArm: { flexion: -30, abduction: 10 },
            leftLowerArm: { flexion: 30 },
          },
        },
      },
    },
    {
      name: "stretch",
      params: {
        kind: "overheadSide",
        side: "right",
        share: 0.9,
        shoulder: 170,
        elbow: 15,
        enter: 1.5,
        hold: 1.5,
        release: 1.5,
      },
    },
    highKnees(4),
  ]),
]);

/**
 * The dance circle's planted figures, metres the hips travel on each beat: a
 * small knee bounce and a slightly wider side-to-side sway, a social dancer's
 * easy groove. A staging choice for this scene, not a measurement.
 */
const BOUNCE: number = 0.04;

/** See `BOUNCE`. */
const SWAY: number = 0.05;

const DANCE_CIRCLE: SceneBuild.Composition = scene("dance-circle", [
  person("ny", "f1", 0, 0, 0, [
    {
      name: "dance",
      params: {
        kind: "bounce",
        bpm: 112,
        lead: 0.4,
        beats: plantedBeats(6),
        excursion: BOUNCE,
      },
    },
    {
      name: "dance",
      params: {
        kind: "stepTouch",
        bpm: 112,
        lead: 0.4,
        lift: 0.05,
        beats: stepPattern(STEP_TOUCH_PATTERN, 6),
      },
    },
    {
      name: "sway",
      params: {
        bpm: 112,
        lead: 0.4,
        beats: plantedBeats(6),
        excursion: SWAY,
      },
    },
    {
      name: "dance",
      params: {
        kind: "boxStep",
        bpm: 112,
        lead: 0.4,
        lift: 0.05,
        beats: stepPattern(BOX_STEP_PATTERN, 6),
      },
    },
  ]),
  person("ol", "m1", 1.04, 1.8, 240, [
    {
      name: "sway",
      params: {
        bpm: 112,
        lead: 0.4,
        beats: plantedBeats(6),
        excursion: SWAY,
      },
    },
    {
      name: "dance",
      params: {
        kind: "bounce",
        bpm: 112,
        lead: 0.4,
        beats: plantedBeats(6),
        excursion: BOUNCE,
      },
    },
    {
      name: "dance",
      params: {
        kind: "stepTouch",
        bpm: 112,
        lead: 0.4,
        lift: 0.05,
        beats: stepPattern(STEP_TOUCH_PATTERN, 6),
      },
    },
    {
      name: "dance",
      params: {
        kind: "boxStep",
        bpm: 112,
        lead: 0.4,
        lift: 0.05,
        beats: stepPattern(BOX_STEP_PATTERN, 6),
      },
    },
  ]),
  person("pia", "f2", -1.04, 1.8, 120, [
    {
      name: "dance",
      params: {
        kind: "stepTouch",
        bpm: 112,
        lead: 0.4,
        lift: 0.05,
        beats: stepPattern(STEP_TOUCH_PATTERN, 6),
      },
    },
    {
      name: "sway",
      params: {
        bpm: 112,
        lead: 0.4,
        beats: plantedBeats(6),
        excursion: SWAY,
      },
    },
    {
      name: "dance",
      params: {
        kind: "bounce",
        bpm: 112,
        lead: 0.4,
        beats: plantedBeats(6),
        excursion: BOUNCE,
      },
    },
    {
      name: "dance",
      params: {
        kind: "boxStep",
        bpm: 112,
        lead: 0.4,
        lift: 0.05,
        beats: stepPattern(BOX_STEP_PATTERN, 6),
      },
    },
  ]),
]);

const COURT: SceneBuild.Composition = scene("court", [
  person("quin", "m2", -2.2, 0, 0, [
    { name: "ballSport", params: { kind: "dribble", count: 8, ...DRILL_BALL_STROKE } },
    { name: "ballSport", params: { kind: "throwIn", ...DRILL_BALL_STROKE } },
    { name: "ballSport", params: { kind: "dribble", count: 8, ...DRILL_BALL_STROKE } },
    { name: "ballSport", params: { kind: "throwIn", ...DRILL_BALL_STROKE } },
  ]),
  person("rae", "f1", -0.7, 0, 0, [
    ...[0, 1, 2, 3].flatMap((): SceneBuild.Action[] => [
      { name: "ballSport", params: { kind: "set", ...DRILL_BALL_STROKE } },
      { name: "ballSport", params: { kind: "dig", ...DRILL_BALL_STROKE } },
    ]),
    { name: "ballSport", params: { kind: "set", ...DRILL_BALL_STROKE } },
  ]),
  person("sol", "m1", 0.8, 0, 0, [
    {
      name: "baseball",
      params: {
        kind: "catcherCrouch",
        throwing: "right",
        set: 0.45,
        hold: 2,
        glove: CATCHER_GLOVE,
      },
    },
    {
      name: "baseball",
      params: {
        kind: "groundBall",
        throwing: "right",
        set: 0.45,
        hold: 1.8,
        diameter: 0.074,
      },
    },
    {
      name: "baseball",
      params: {
        kind: "catcherCrouch",
        throwing: "right",
        set: 0.45,
        hold: 2,
        glove: CATCHER_GLOVE,
      },
    },
    {
      name: "baseball",
      params: {
        kind: "groundBall",
        throwing: "right",
        set: 0.45,
        hold: 1.8,
        diameter: 0.074,
      },
    },
  ]),
  person("tam", "f2", 2.3, 0, 0, [
    { name: "racket", params: readyRacket(1.35) },
    { name: "splitStep", params: { split: racketSplit(), hand: "right" } },
    { name: "racket", params: readyRacket(1.35) },
    { name: "splitStep", params: { split: racketSplit(), hand: "right" } },
    { name: "athletics", params: { ...SPRINT_START, hold: 2 } },
  ]),
]);

const GYMNASTICS: SceneBuild.Composition = scene("gymnastics-floor", [
  person("uma", "f1", -1, 0, 0, [
    {
      name: "handstand",
      params: {
        hold: 1.5,
        foldSeconds: 0.7,
        invertSeconds: 1.0,
        folded: HANDSTAND_FOLDED,
      },
    },
    {
      name: "tumble",
      params: { ...floorTumble("cartwheel", "right", -1, 0, 0), blend: 0.15 },
    },
    { name: "stand", params: { hold: 0.3 } },
    { name: "forwardRoll", params: FLOOR_ROLL },
    {
      name: "kneel",
      params: {
        kind: "both",
        knee: "right",
        step: 0.4,
        lower: 0.5,
        settle: 0.3,
        hold: 0.5,
        rise: true,
        posture: "entered",
      },
    },
  ]),
  person("vic", "m1", 1, 0, 0, [
    { name: "forwardRoll", params: FLOOR_ROLL },
    { name: "backwardRoll", params: FLOOR_ROLL },
    {
      name: "handstand",
      params: {
        hold: 1,
        foldSeconds: 0.7,
        invertSeconds: 1.0,
        folded: HANDSTAND_FOLDED,
      },
    },
    { name: "crawl", params: { kind: "knees", count: 2 } },
  ]),
]);

const POOL_WATER: number = 1.1;

const POOL: SceneBuild.Composition = scene("pool", [
  person("wil", "m2", -0.8, 0, 0, [
    { name: "swim", params: { kind: "frontCrawl", water: POOL_WATER, count: 6 } },
    { name: "swim", params: { kind: "treadWater", water: POOL_WATER, count: 1 } },
    { name: "swim", params: { kind: "backstroke", water: POOL_WATER, count: 4 } },
  ]),
  person("xia", "f2", 0.8, 0, 0, [
    { name: "swim", params: { kind: "treadWater", water: POOL_WATER, count: 2 } },
    { name: "swim", params: { kind: "breaststroke", water: POOL_WATER, count: 5 } },
    { name: "swim", params: { kind: "frontCrawl", water: POOL_WATER, count: 4 } },
  ]),
]);

/** The sport scenes master's vocabulary plays. */
export const SCENES_SPORT: readonly IScene[] = [
  {
    id: "warm-up",
    title: "Park warm-up",
    summary:
      "Four people warm up: jogging, squats and lunges, jumping jacks, stretches and high knees.",
    setting: "sport",
    cast: [
      { subject: "jo", role: "jogger" },
      { subject: "kim", role: "squats" },
      { subject: "lou", role: "jumping jacks" },
      { subject: "mo", role: "stretches" },
    ],
    composition: WARM_UP,
    takes: SceneTakes.of(WARM_UP),
    camera: { view: "three-quarter" },
    needs: [],
    featured: 3,
  },
  {
    id: "dance-circle",
    title: "Dance circle",
    summary:
      "Three dancers in a circle bounce, sway and step-touch in turn, then box-step together.",
    setting: "sport",
    cast: [
      { subject: "ny", role: "dancer" },
      { subject: "ol", role: "dancer" },
      { subject: "pia", role: "dancer" },
    ],
    composition: DANCE_CIRCLE,
    takes: SceneTakes.of(DANCE_CIRCLE),
    camera: { view: "three-quarter" },
    needs: [],
    featured: 4,
  },
  {
    id: "court-drills",
    title: "Court drills",
    summary:
      "Four players drill side by side: dribbles, sets and digs, fielding and tennis footwork.",
    setting: "sport",
    cast: [
      { subject: "quin", role: "basketball and football" },
      { subject: "rae", role: "volleyball" },
      { subject: "sol", role: "baseball" },
      { subject: "tam", role: "tennis and athletics" },
    ],
    composition: COURT,
    takes: SceneTakes.of(COURT),
    camera: { view: "front" },
    needs: [],
  },
  {
    id: "gymnastics-floor",
    title: "Gymnastics floor",
    summary:
      "Two gymnasts work the floor with holds, rolls, a cartwheel, a kneel and a crawl.",
    setting: "sport",
    cast: [
      { subject: "uma", role: "gymnast" },
      { subject: "vic", role: "gymnast" },
    ],
    composition: GYMNASTICS,
    takes: SceneTakes.of(GYMNASTICS),
    camera: { view: "side" },
    needs: [],
  },
  {
    id: "pool",
    title: "Pool lanes",
    summary:
      "Two swimmers switch strokes: crawl to backstroke, and breaststroke to crawl.",
    setting: "sport",
    cast: [
      { subject: "wil", role: "swimmer" },
      { subject: "xia", role: "swimmer" },
    ],
    composition: POOL,
    takes: SceneTakes.of(POOL),
    camera: { view: "three-quarter" },
    needs: [],
  },
];
