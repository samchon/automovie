import { AutoMovieMotionHumanBend, AutoMovieMotionHumanPace } from "@automovie/motions";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanPartReachArm,
  IAutoMovieMotionHumanPose,
  IAutoMovieMotionHumanSupport,
  IAutoMovieVector3,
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
import { cartwheel } from "./tumblingCourse";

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

const HANDSTAND_INVERTED: IAutoMovieMotionHumanExerciseKey.IKey = {
  pitch: 180,
  roll: 0,
  yaw: 0,
  lift: 0,
  joints: { leftUpperArm: [180, 0, 0], rightUpperArm: [180, 0, 0] },
};

const FLOOR_ROLL: AutoMovieMotionHumanFloor.IRoll = {
  tuck: { trunk: { spine: [30, 0, 0], neck: 25 }, both: { hip: 110, knee: 125 } },
  crouch: 0.8,
  invert: 0.5,
  land: 0.5,
  rise: 1.0,
};

const SPRINT_START: Omit<
  Extract<AutoMovieMotionHumanSport.ISprintStart, { drive?: never }>,
  "hold" | "on"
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
};

const BASKETBALL_SHOULDER_FRAME: IAutoMovieMotionFrameTarget = {
  type: "between",
  a: { type: "place", name: "shoulder", side: "left" },
  b: { type: "place", name: "shoulder", side: "right" },
  axes: "root",
};

function armLengths(
  share: number,
): IAutoMovieMotionFrameTargetProportional.IDistance {
  return { shares: { upperArm: share, forearm: share } };
}

function palmGoal(
  side: AutoMovieHumanSide,
  place: IAutoMovieMotionFrameTarget,
  normal: IAutoMovieVector3,
  fingers: IAutoMovieVector3,
): IAutoMovieMotionHumanEffectorGoal {
  const out: 1 | -1 = side === "left" ? 1 : -1;
  return {
    effector: { type: "hand", side, surface: "palm" },
    target: {
      type: "proportional",
      of: place,
      axes: "heading",
      facing: {
        y: { ...normal, x: out * normal.x },
        z: { ...fingers, x: out * fingers.x },
        exact: "y",
      },
    },
    align: "frame",
    track: "live",
  };
}

function dribbleGoal(
  side: AutoMovieHumanSide,
  pushed: number,
): IAutoMovieMotionHumanEffectorGoal {
  const out: 1 | -1 = side === "left" ? 1 : -1;
  return palmGoal(
    side,
    {
      type: "proportional",
      of: { type: "root" },
      x: { shares: { shoulderHalfWidth: 1.5 * out } },
      y: { shares: { waistHeight: 1, upperArm: -pushed, forearm: -pushed } },
      z: armLengths(0.25),
    },
    { x: 0, y: -1, z: 0 },
    { x: 0, y: 0, z: 1 },
  );
}

const DRIBBLE_HIGH: IAutoMovieMotionHumanEffectorGoal = dribbleGoal("right", 0);

const DRIBBLE_STROKE: AutoMovieMotionHumanSport.ITeamStroke = {
  beats: {
    ready: { seconds: 0.5, posture: { ...UPRIGHT_POSE, pitch: 15, lift: -0.05 } },
    strokeStart: { seconds: 0.05, posture: { ...UPRIGHT_POSE, pitch: 15, lift: -0.05 } },
    stroke: { seconds: 0.25, posture: { ...UPRIGHT_POSE, pitch: 15, lift: -0.05 } },
    strokeEnd: { seconds: 0.25, posture: { ...UPRIGHT_POSE, pitch: 15, lift: -0.05 } },
    relax: { seconds: 0.2, posture: UPRIGHT_POSE },
  },
  recovery: 0.5,
  arms: [
    {
      side: "right",
      elbow: AutoMovieMotionHumanBend.arm("right", "hips", 0, 1),
      shape: "flat",
      recourse: [],
      back: "end",
      stages: [
        { type: "goal", goal: DRIBBLE_HIGH, start: "ready" },
        // Each bounce raises the hand again before it pushes the ball down.
        { type: "goal", goal: DRIBBLE_HIGH, start: "strokeStart" },
        { type: "goal", goal: dribbleGoal("right", 0.25), start: "stroke" },
        { type: "goal", goal: DRIBBLE_HIGH, start: "strokeEnd", end: "relax" },
      ],
    },
  ],
};

function throwInArm(
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanPartReachArm<string>["props"] {
  const out: 1 | -1 = side === "left" ? 1 : -1;
  const rise: number = (30 * Math.PI) / 180;
  const behind: IAutoMovieMotionFrameTargetProportional = {
    type: "proportional",
    of: { type: "link", link: "head" },
    axes: "heading",
    x: { metres: out * 0.11 },
    y: { shares: { headRadius: 1 } },
    z: armLengths(-0.15),
  };
  const release: IAutoMovieMotionFrameTarget = {
    type: "extended",
    of: {
      ...behind,
      facing: {
        z: { x: 0, y: Math.sin(rise), z: Math.cos(rise) },
        y: { x: 0, y: Math.cos(rise), z: -Math.sin(rise) },
      },
    },
    limb: "arm",
    side,
    share: 0.9,
  };
  return {
    side,
    elbow: AutoMovieMotionHumanBend.arm(side, "shoulder", 1, 0),
    shape: "flat",
    recourse: [],
    back: "end",
    stages: [
      {
        type: "goal",
        goal: palmGoal(side, behind, { x: -1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }),
        start: "ready",
        end: "strokeStart",
      },
      {
        type: "goal",
        goal: palmGoal(side, release, { x: -1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }),
        start: "stroke",
        end: "relax",
      },
    ],
  };
}

const THROW_IN_STROKE: AutoMovieMotionHumanSport.ITeamStroke = {
  beats: {
    ready: { seconds: 0.7, posture: { ...UPRIGHT_POSE, pitch: -10 } },
    strokeStart: { seconds: 0.05, posture: { ...UPRIGHT_POSE, pitch: -10 } },
    stroke: { seconds: 0.35, posture: { ...UPRIGHT_POSE, pitch: 15 } },
    strokeEnd: { seconds: 0.2, posture: { ...UPRIGHT_POSE, pitch: 15 } },
    relax: { seconds: 0.2, posture: UPRIGHT_POSE },
  },
  recovery: 0.5,
  arms: [throwInArm("left"), throwInArm("right")],
};

function volleyDigArm(
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanPartReachArm<string>["props"] {
  const platform = (below: number): IAutoMovieMotionHumanEffectorGoal => {
    const along: IAutoMovieVector3 = {
      x: 0,
      y: -Math.sin((below * Math.PI) / 180),
      z: Math.cos((below * Math.PI) / 180),
    };
    return palmGoal(
      side,
      {
        type: "proportional",
        of: BASKETBALL_SHOULDER_FRAME,
        y: armLengths(along.y),
        z: armLengths(along.z),
      },
      { x: -1, y: 0, z: 0 },
      along,
    );
  };
  return {
    side,
    elbow: AutoMovieMotionHumanBend.arm(side, "hips", 0, 1),
    shape: "flat",
    recourse: [],
    back: "end",
    stages: [
      { type: "goal", goal: platform(40), start: "ready", end: "strokeStart" },
      { type: "goal", goal: platform(30), start: "stroke", end: "relax" },
    ],
  };
}

const VOLLEY_DIG_STROKE: AutoMovieMotionHumanSport.ITeamStroke = {
  beats: {
    ready: { seconds: 0.5, posture: { ...UPRIGHT_POSE, pitch: 25, lift: -0.08 } },
    strokeStart: { seconds: 0.05, posture: { ...UPRIGHT_POSE, pitch: 25, lift: -0.08 } },
    stroke: { seconds: 0.25, posture: { ...UPRIGHT_POSE, pitch: 25, lift: -0.08 } },
    strokeEnd: { seconds: 0.2, posture: { ...UPRIGHT_POSE, pitch: 25, lift: -0.08 } },
    relax: { seconds: 0.2, posture: UPRIGHT_POSE },
  },
  recovery: 0.5,
  arms: [volleyDigArm("left"), volleyDigArm("right")],
};

function volleySetArm(
  side: AutoMovieHumanSide,
): IAutoMovieMotionHumanPartReachArm<string>["props"] {
  const out: 1 | -1 = side === "left" ? 1 : -1;
  const setting = (
    height: IAutoMovieMotionFrameTargetProportional.IDistance,
  ): IAutoMovieMotionHumanEffectorGoal =>
    palmGoal(
      side,
      {
        type: "proportional",
        of: { type: "root" },
        x: { shares: { shoulderHalfWidth: 0.6 * out } },
        y: height,
        z: armLengths(0.1),
      },
      { x: -0.3, y: 0.7, z: 0.648 },
      { x: 0.356, y: 0.712, z: -0.605 },
    );
  return {
    side,
    elbow: AutoMovieMotionHumanBend.arm(side, "shoulder", 1, 0),
    shape: "flat",
    recourse: [],
    back: "end",
    stages: [
      {
        type: "goal",
        goal: setting({ shares: { stature: 1 } }),
        start: "ready",
        end: "strokeStart",
      },
      {
        type: "goal",
        goal: setting({ shares: { shoulderHeight: 1, upperArm: 0.92, forearm: 0.92 } }),
        start: "stroke",
        end: "relax",
      },
    ],
  };
}

const VOLLEY_SET_STROKE: AutoMovieMotionHumanSport.ITeamStroke = {
  beats: {
    ready: { seconds: 0.5, posture: { ...UPRIGHT_POSE, pitch: 5, lift: -0.05 } },
    strokeStart: { seconds: 0.05, posture: { ...UPRIGHT_POSE, pitch: 5, lift: -0.05 } },
    stroke: { seconds: 0.25, posture: UPRIGHT_POSE },
    strokeEnd: { seconds: 0.2, posture: UPRIGHT_POSE },
    relax: { seconds: 0.2, posture: UPRIGHT_POSE },
  },
  recovery: 0.5,
  arms: [volleySetArm("left"), volleySetArm("right")],
};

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
    const raised: IAutoMovieMotionHumanPose.IBodyShape = {
      joints: {
        [`${leg}UpperLeg`]: { flexion: flexion.upperLeg },
        [`${leg}LowerLeg`]: { flexion: flexion.lowerLeg },
        [`${leg}Foot`]: { flexion: flexion.foot },
        [`${leg}UpperArm`]: { flexion: -30, abduction: 10 },
        [`${stance}UpperArm`]: { flexion: 45, abduction: 10 },
        leftLowerArm: { flexion: 90 },
        rightLowerArm: { flexion: 90 },
      },
    };
    stances.push(
      {
        contacts: [{ part: stance === "left" ? "leftFoot" : "rightFoot", kind: "bear" }],
        free: [leg === "left" ? "leftFoot" : "rightFoot"],
        duration: upSeconds,
        prefer: raised,
      },
      {
        contacts: BOTH_FEET,
        duration: downSeconds,
        prefer: DRILL_REST_ARMS,
      },
    );
  }
  return {
    name: "support",
    params: { stances, ends: { kind: "standing" } },
  };
}

/** High knees in place, `count` alternating drives on a running cadence. */
function highKnees(count: number): SceneBuild.Action {
  return legDrill({ upperLeg: 90, lowerLeg: 90, foot: -15 }, count, 0.6, 0.6);
}

/** Alternating butt kicks (130 deg knee flexion, Novacheck 1998). */
function buttKicks(count: number): SceneBuild.Action {
  return legDrill({ upperLeg: 10, lowerLeg: 130, foot: -20 }, count, 0.3, 0.3);
}

/**
 * Airborne jumping-jack hops (`count` of them): each 4 cm hop (`0.18` s
 * flight) opens into `jumpingJackBout`'s overhead/abducted shape and lands
 * smoothly. True two-hop wide-stance landing bounce awaits a retained
 * `AutoMovieMotionHumanWorkout.exercise` `"jumpingJack"` template.
 */
function jumpingJack(count: number): SceneBuild.Action[] {
  const actions: SceneBuild.Action[] = [];
  for (let i: number = 0; i < count; i++) {
    actions.push(
      {
        name: "salto",
        params: {
          somersaults: 0,
          apex: 0.04,
          push: 0.15,
          depth: 20,
          shape: { both: { spread: 12, raise: 170, elbow: 10 } },
        },
      },
      { name: "land", params: { recover: 0.15, depth: 20 } },
    );
  }
  return actions;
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

function lungeBottom(lead: AutoMovieHumanSide): IAutoMovieMotionHumanPose.IBodyShape {
  const trail: AutoMovieHumanSide = lead === "left" ? "right" : "left";
  return {
    joints: {
      ...LUNGE_STOOD.joints,
      [`${lead}UpperLeg`]: { flexion: 90 },
      [`${lead}LowerLeg`]: { flexion: 90 },
      [`${lead}Foot`]: { flexion: 0 },
      [`${trail}UpperLeg`]: { flexion: 0 },
      [`${trail}LowerLeg`]: { flexion: 90 },
    },
  };
}

/** Two forward lunges on one side, stepping out, lowering, rising and stepping back. */
function lunge(side: AutoMovieHumanSide): SceneBuild.Action {
  const leadPart: IAutoMovieMotionHumanSupport.Part =
    side === "left" ? "leftFoot" : "rightFoot";
  const trailPart: IAutoMovieMotionHumanSupport.Part =
    side === "left" ? "rightFoot" : "leftFoot";
  const strideTarget = {
    kind: "point" as const,
    at: { x: side === "left" ? 0.12 : -0.12, y: 0, z: 0.72 },
    frame: "performer" as const,
  };
  const stances: IAutoMovieMotionHumanSupport.IStance[] = [];
  for (let i: number = 0; i < 2; i++) {
    stances.push(
      {
        contacts: [
          { part: trailPart, kind: "bear" },
          { part: leadPart, kind: "bear", target: strideTarget, step: true, lift: 0.06 },
        ],
        duration: 0.25,
        prefer: lungePlanted(side),
      },
      {
        contacts: [
          { part: trailPart, kind: "bear" },
          { part: leadPart, kind: "bear" },
        ],
        duration: 0.75,
        prefer: lungeBottom(side),
      },
      {
        contacts: [
          { part: trailPart, kind: "bear" },
          { part: leadPart, kind: "bear" },
        ],
        duration: 0.6,
        prefer: lungePlanted(side),
      },
      {
        contacts: [
          { part: trailPart, kind: "bear" },
          { part: leadPart, kind: "bear", step: true, lift: 0.06 },
        ],
        duration: 0.2,
        prefer: LUNGE_STOOD,
      },
    );
  }
  return {
    name: "support",
    params: { stances, ends: { kind: "standing" } },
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
  return { version: 3, seed, performers, mutuals: [] };
}

const WARM_UP: SceneBuild.Composition = scene("warm-up", [
  person("jo", "m1", -2.4, 0, 0, [
    { name: "run", params: { to: to(-2.4, 4), pace: AutoMovieMotionHumanPace.JOG } },
    { name: "run", params: { to: to(-2.4, 0.5), pace: AutoMovieMotionHumanPace.JOG } },
    buttKicks(4),
    highKnees(4),
  ]),
  person("kim", "f1", -0.8, 1.5, 180, [
    {
      name: "drillDrill",
      params: {
        kind: "squat",
        side: "right",
        count: 3,
        enter: 0.3,
        reach: 2.0,
        hold: 0,
        return: 1.0,
        release: 0.3,
        effort: {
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
        },
      },
    },
    lunge("left"),
    lunge("right"),
  ]),
  person("lou", "m2", 0.8, 1.5, 180, [
    ...jumpingJack(4),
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
    ...jumpingJack(3),
  ]),
  person("mo", "f2", 2.4, 1.5, 180, [
    {
      name: "drillDrill",
      params: {
        kind: "quadStretch",
        side: "left",
        count: 1,
        enter: 0.3,
        reach: 1.5,
        hold: 1.5,
        return: 1.5,
        release: 0.3,
        effort: {
          joints: {
            leftUpperLeg: { flexion: { type: "jointRange", share: 0.9, toward: "minimum" } },
            leftLowerLeg: [130, 0, 0],
            leftUpperArm: [-45, 0, 0],
            leftLowerArm: [45, 0, 0],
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
    { name: "ballSport", params: { kind: "dribble", count: 8, ...DRIBBLE_STROKE } },
    { name: "ballSport", params: { kind: "throwIn", ...THROW_IN_STROKE } },
    { name: "ballSport", params: { kind: "dribble", count: 8, ...DRIBBLE_STROKE } },
    { name: "ballSport", params: { kind: "throwIn", ...THROW_IN_STROKE } },
  ]),
  person("rae", "f1", -0.7, 0, 0, [
    ...[0, 1, 2, 3].flatMap((): SceneBuild.Action[] => [
      { name: "ballSport", params: { kind: "set", ...VOLLEY_SET_STROKE } },
      { name: "ballSport", params: { kind: "dig", ...VOLLEY_DIG_STROKE } },
    ]),
    { name: "ballSport", params: { kind: "set", ...VOLLEY_SET_STROKE } },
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
        inverted: HANDSTAND_INVERTED,
      },
    },
    {
      name: "tumble",
      params: { ...cartwheel("right", -1, 0, 0), blend: 0.15 },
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
        inverted: HANDSTAND_INVERTED,
      },
    },
    { name: "crawl", params: { count: 2, stride: 0.35, lift: 0.04, lower: 1, cycle: 1.2 } },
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
