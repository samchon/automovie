import {
  AutoMovieMotionHumanBend,
  type AutoMovieMotionHumanFloor,
  type AutoMovieMotionHumanSport,
} from "@automovie/motions";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanPartReachArm,
  IAutoMovieMotionHumanThighTrap,
  IAutoMovieVector3,
} from "@automovie/interface";

import { galleryGestureStroke } from "../../motions/package/galleryGestureStroke";
import type { IScene } from "../structures/IScene";
import { FIST_PUMP } from "./FIST_PUMP";
import { INSTEP_KICK } from "./INSTEP_KICK";
import { SceneBuild } from "./SceneBuild";
import { stockBallRadius } from "./stockBallRadius";
import { cartwheel, frontHandspring, handspringVault, roundOff } from "./tumblingCourse";

const { act, at, object, person, scene, to }: typeof SceneBuild = SceneBuild;

const IDENTITY_ROTATION = { x: 0, y: 0, z: 0, w: 1 } as const;

const UPRIGHT_POSE: IAutoMovieMotionHumanExerciseKey.IKey = {
  yaw: 0,
  pitch: 0,
  roll: 0,
  lift: 0,
  joints: {},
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

function throwInArm(
  side: AutoMovieHumanSide,
  prop: string,
): IAutoMovieMotionHumanPartReachArm<string>["props"] {
  const out: 1 | -1 = side === "left" ? 1 : -1;
  const rise: number = (30 * Math.PI) / 180;
  const behind: IAutoMovieMotionFrameTargetProportional = {
    type: "proportional",
    of: { type: "link", link: "head" },
    axes: "heading",
    x: { radii: { [prop]: out } },
    y: { shares: { headRadius: 1 } },
    z: armLengths(-0.15),
  };
  const palmGoal = (
    place: IAutoMovieMotionFrameTarget,
  ): IAutoMovieMotionHumanEffectorGoal => ({
    effector: { type: "hand", side, surface: "palm" },
    target: {
      type: "proportional",
      of: place,
      axes: "heading",
      facing: {
        y: { x: -out, y: 0, z: 0 },
        z: { x: 0, y: 1, z: 0 },
        exact: "y",
      },
    },
    align: "frame",
    track: "live",
  });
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
      { type: "goal", goal: palmGoal(behind), start: "ready", end: "strokeStart" },
      { type: "goal", goal: palmGoal(release), start: "stroke", end: "relax" },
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
  arms: [throwInArm("left", "ball"), throwInArm("right", "ball")],
};

function setShotArm(
  side: AutoMovieHumanSide,
  prop: string,
): IAutoMovieMotionHumanPartReachArm<string>["props"] {
  const sign: 1 | -1 = side === "left" ? 1 : -1;
  const placed = (
    atPos: readonly [number, number, number],
    normal: readonly [number, number, number],
  ): IAutoMovieMotionHumanEffectorGoal => ({
    effector: { type: "hand", side, surface: "palm" },
    target: {
      type: "proportional",
      of: BASKETBALL_SHOULDER_FRAME,
      x: {
        shares: { upperArm: sign * atPos[0], forearm: sign * atPos[0] },
        radii: { [prop]: sign },
      },
      y: armLengths(atPos[1]),
      z: armLengths(atPos[2]),
      facing: {
        y: { x: sign * normal[0], y: normal[1], z: normal[2] },
        z: { x: 0, y: 1, z: 0 },
        exact: "y",
      },
    },
    align: "frame",
    track: "live",
  });
  const ready = placed([0, 0.18, 0.34], [-1, 0, 0]);
  const stroke = placed([0, 0.85, 0.42], [0, 1, 0.4]);
  return {
    side,
    elbow: AutoMovieMotionHumanBend.arm(side, "hips", 0, 1),
    shape: "flat",
    recourse: [],
    back: "end",
    stages: [
      { type: "goal", goal: ready, start: "ready", end: "strokeStart" },
      { type: "goal", goal: stroke, start: "stroke", end: "relax" },
    ],
  };
}

const SET_SHOT_STROKE: AutoMovieMotionHumanSport.ITeamStroke = {
  beats: {
    ready: {
      seconds: 0.45,
      posture: {
        ...UPRIGHT_POSE,
        pitch: 6,
        lift: -0.06,
        joints: {
          leftUpperLeg: [30, 0, 0],
          rightUpperLeg: [30, 0, 0],
          leftLowerLeg: [40, 0, 0],
          rightLowerLeg: [40, 0, 0],
        },
      },
    },
    strokeStart: {
      seconds: 0.05,
      posture: {
        ...UPRIGHT_POSE,
        pitch: 6,
        lift: -0.06,
        joints: {
          leftUpperLeg: [30, 0, 0],
          rightUpperLeg: [30, 0, 0],
          leftLowerLeg: [40, 0, 0],
          rightLowerLeg: [40, 0, 0],
        },
      },
    },
    stroke: { seconds: 0.35, posture: UPRIGHT_POSE },
    strokeEnd: { seconds: 0.2, posture: UPRIGHT_POSE },
    relax: { seconds: 0.2, posture: UPRIGHT_POSE },
  },
  recovery: 0.5,
  arms: [setShotArm("left", "ball"), setShotArm("right", "ball")],
};

const CHEST_PASS_MARKS = {
  ready: { x: 0, y: -0.2, z: 0.31 },
  stroke: { x: 0, y: -0.25, z: 0.76 },
  strokeEnd: { x: 0.06, y: -0.25, z: 0.84 },
} as const;

const CONTEST_MARKS = {
  elbow: { x: 0.35, y: -0.25, z: 0.15 },
  ready: { x: 0.1, y: 0.34, z: 0.175 },
  raised: { x: 0.1, y: 0.73, z: 0.21 },
} as const;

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

const STANDING_GET_UP: {
  lead: "right";
  route: readonly [
    ...AutoMovieMotionHumanFloor.IRiseStep[],
    AutoMovieMotionHumanFloor.IRiseStep & { stage: "stood" },
  ];
} = {
  lead: "right",
  route: [
    { stage: "sit", seconds: 0.8, posture: { both: { hip: 90, knee: 90 } } },
    {
      stage: "squat",
      seconds: 0.8,
      posture: { trunk: { pitch: 30 }, both: { hip: 110, knee: 115 } },
    },
    { stage: "stood", seconds: 0.8, posture: { trunk: { pitch: 0 } } },
  ],
};

function worldFrame(position: IAutoMovieVector3): IAutoMovieMotionFrameTarget {
  return { type: "world", transform: { position, rotation: IDENTITY_ROTATION } };
}

/**
 * The shot's aim: low inside the keeper's right post, his right lying toward
 * +X as he faces the pitch along -Z on the goal line at z 11.
 */
const SHOT_TARGET: {
  kind: "point";
  at: IAutoMovieVector3;
  frame: "world";
} = {
  kind: "point",
  at: { x: 1.5, y: 0.5, z: 11 },
  frame: "world",
};

/**
 * The instep shot's launch, m/s: the ball leaves at 18 m/s horizontally, the
 * low end of the 18 to 35 m/s of a maximal instep kick (Kellis and Katis
 * 2007, J Sports Sci Med 6:154), as a small-sided shot after a trap. The
 * 1 m/s lift keeps it low (the scene's choice).
 */
const SHOT: IShotVelocity = { speed: 18, lift: 1 };

/** The striker's receiving mark for the throw-in. */
const RECEIVING_MARK: ReturnType<typeof to> = to(0, 3);

/** The striker's displayed chest mark as he faces the incoming header. */
const CHEST_MARK: IAutoMovieVector3 = { x: 0, y: 1.23, z: 2.84 };

/**
 * Where the throw-in's ball passes, world metres: a quarter metre before the
 * midfielder's forehead toward the thrower, 1.6 m up for the f1 body's
 * 1.70 m stature (the scene's choice).
 */
const THROW_AT: IAutoMovieVector3 = { x: -0.25, y: 1.6, z: 0 };

/**
 * Seconds from the throw-in's release to its ball passing {@link THROW_AT},
 * where the header meets it: 0.67 s, the scene's choice, near the flight a
 * throw-in rising at its 30 degrees takes over the 2.75 m from the thrower.
 */
const THROW_FLIGHT: number = 0.67;

/** The 6 m/s nod-on and its height at the authored chest mark. */
const NOD_SPEED: number = 6;

/**
 * One side shuffle's foot timing: each foot takes the motion defaults'
 * published `step.period`, 0.35 s, read from the 2 to 3.5 steps a second of
 * footwork (provisional).
 */
const SLIDE: ISwingWindow = {
  leadSeconds: 0.35,
  followSeconds: 0.35,
};

/**
 * The keeper's shuffle to his own left, facing the pitch along -Z: half a
 * metre, a provisional and unsourced length within the shuffle's admitted
 * range.
 */
const KEEPER_LEFT: IAutoMovieVector3 = { x: -0.5, y: 0, z: 0 };

/** The keeper's shuffle to his own right, facing the pitch along -Z. */
const KEEPER_RIGHT: IAutoMovieVector3 = { x: 0.5, y: 0, z: 0 };

/** The chest's descending touch feeds the near thigh in the same stance. */
const THIGH_UPRIGHT: IAutoMovieMotionHumanExerciseKey.IKey = {
  yaw: 0, pitch: 0, roll: 0, lift: 0, joints: {},
};
const THIGH_RAISED: IAutoMovieMotionHumanExerciseKey.IKey = {
  ...THIGH_UPRIGHT,
  joints: { rightUpperLeg: [48, 0, 0], rightLowerLeg: [72, 0, 0], rightFoot: [18, 0, 0] },
};
const THIGH_CONTROL: IAutoMovieMotionHumanThighTrap = {
  ball: "ball",
  side: "right",
  share: 0.55,
  gather: { seconds: 0.025, posture: THIGH_UPRIGHT },
  lift: { seconds: 0.04, posture: THIGH_RAISED },
  receive: { seconds: 0.015, posture: THIGH_RAISED },
  lower: { seconds: 0.24, posture: THIGH_UPRIGHT },
  settle: { seconds: 0.24, posture: THIGH_UPRIGHT },
};

/** World-space centre and dimensions of the Swim Strokes pool, in metres. */
const SWIM_POOL: Readonly<IPoolLane> = { x: 1.2, z: 0.5, water: 1.1, length: 13, edgeWidth: 2.5, freeboard: 0.3 };

const FIVE_A_SIDE_ABOUT: SceneBuild.IAbout = {
  id: "five-a-side",
  title: "Throw-in and goal",
  summary:
    "A throw-in is headed on and chest-trapped, and the striker scores past a diving keeper.",
  setting: "sport",
  roles: {
    ali: "winger",
    bea: "midfielder",
    cyr: "striker",
    dag: "goalkeeper",
  },
  needs: [],
};

/** The sport scenes of football, basketball, gymnastics and swimming. */
export const SCENES_FIELD: readonly IScene[] = [
  SceneBuild.lazyScene(
    FIVE_A_SIDE_ABOUT,
    (compiler) => {
      const nodTarget: IAutoMovieVector3 = {
        ...CHEST_MARK,
        z: CHEST_MARK.z - stockBallRadius("football", compiler),
      };
      const nodResult = compiler.motion.physics.ballistic({
        from: THROW_AT,
        to: nodTarget,
        speed: NOD_SPEED,
        constraint: "horizontal",
      });
      if (!nodResult.success)
        throw new Error(nodResult.errors.map((error) => error.reason).join("\n"));
      const nod = nodResult.value;
      return scene(
        FIVE_A_SIDE_ABOUT,
        "five-a-side",
        [
          person("ali", "m1", -3, -5.4, 0, [
            act("jog", { to: to(-3, 0), face: 90 }),
            act("pickUp", { prop: "ball", handle: "grip", hand: "right", lift: 0.15, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
            act("look", {
              recruit: "trunk",
              target: { type: "site", entity: "bea", site: "face" },
              rise: 0.35,
              hold: 0.6,
              fall: 0.35,
            }),
            act(
              "gesture",
              galleryGestureStroke({
                kind: "point",
                target: {
                  kind: "point",
                  frame: "world",
                  at: { ...RECEIVING_MARK, y: 1.4 },
                },
              }),
            ),
            act(
              "throwIn",
              {
                ...THROW_IN_STROKE,
                prop: "ball",
                at: THROW_AT,
                flightDuration: THROW_FLIGHT,
              },
              { anchor: "fs-throw" },
            ),
            act("jog", { to: to(-1.5, 1.5) }),
            act("gesture", galleryGestureStroke({ kind: "cheer" })),
          ]),
          // She faces between the thrower and the striker, so the nod-on turns
          // the ball through her heading.
          person("bea", "f1", 2.5, -2, 270, [
            act("jog", { to: to(0.5, -3) }),
            act("jog", { to: to(0, 0), face: 315 }),
            act("gesture", galleryGestureStroke({ kind: "raiseHand", hand: "left" })),
            act(
              "header",
              {
                ball: "ball",
                target: { kind: "point", at: nodTarget, frame: "world" },
                // The header test's own lean and recovery spans.
                impact: 0.4,
                recovery: 0.5,
                speed: NOD_SPEED,
                lift: nod.velocity.y,
              },
              {
                anchor: "fs-header",
                sync: {
                  of: "fs-throw",
                  event: "stroke",
                  align: "stroke",
                  offset: THROW_FLIGHT,
                },
              },
            ),
            act("jog", { to: to(0.9, 2.6) }),
            act("gesture", galleryGestureStroke({ kind: "cheer" })),
          ]),
          person("cyr", "m2", 2, 1, 0, [
            act("jog", { to: to(2.3, 4) }),
            act("jog", { to: RECEIVING_MARK, face: 180 }),
            act("gesture", galleryGestureStroke({ kind: "raiseHand", hand: "left" })),
            act(
              "chestTrap",
              { ball: "ball", point: CHEST_MARK, impact: 0.28, recovery: 0.035 },
              {
                sync: {
                  of: "fs-header",
                  event: "stroke",
                  align: "trap",
                  offset: nod.time,
                },
              },
            ),
            act("thighTrap", THIGH_CONTROL),
            act("walk", { to: to(-0.02, 2.18), via: [to(-0.55, 2.84), to(-0.55, 2.2)], face: 0 }),
            act(
              "kickLeft",
              {
                ball: "ball",
                target: SHOT_TARGET,
                speed: SHOT.speed,
                lift: SHOT.lift,
                contactSpeed: 18,
                follow: 0.3,
                ...INSTEP_KICK,
              },
              { anchor: "shot" },
            ),
            act(
              "gesture",
              galleryGestureStroke({ kind: "fistPump", count: 3, pump: FIST_PUMP }),
            ),
          ]),
          person("dag", "m1", 0, 11, 180, [
            act("gesture", galleryGestureStroke({ kind: "clap", count: 2 })),
            act("gesture", galleryGestureStroke({ kind: "point", target: at("bea", "face") })),
            // The keeper shuffles across the goal mouth half a metre at a time.
            act("sideShuffle", { travel: KEEPER_LEFT, ...SLIDE }),
            act("sideShuffle", { travel: KEEPER_RIGHT, ...SLIDE }),
            act("sideShuffle", { travel: KEEPER_RIGHT, ...SLIDE }),
            act("sideShuffle", { travel: KEEPER_LEFT, ...SLIDE }),
            act("gesture", galleryGestureStroke({ kind: "clap", count: 2 })),
            act("gesture", galleryGestureStroke({ kind: "stopPalm" })),
            act("sideShuffle", { travel: KEEPER_RIGHT, ...SLIDE }),
            act("sideShuffle", { travel: KEEPER_LEFT, ...SLIDE }),
            act("goalkeeperDiveRight", {
              feet: "both", push: 0.21, velocity: { x: 2.65, y: 1.36, z: -0.1 },
              friction: 0.55, settle: 0.62,
            }, { sync: { of: "shot", event: "stroke" } }),
            act("getUp", STANDING_GET_UP),
          ]),
        ],
        // The ball on the touchline before the thrower's feet; the traps carry
        // it on to the striker's.
        [object("ball", "createSphericalBall", "football", -2.7, 0)],
      );
    },
  ),
  scene(
    {
      id: "shoot-around",
      title: "Shoot-around",
      summary:
        "A guard passes to a forward, contests his shot at the rim and shakes her head.",
      setting: "sport",
      roles: { eli: "guard", fen: "forward" },
      needs: [],
    },
    "shoot-around",
    [
      person("eli", "f2", 0, -0.6, 0, [
        act("gesture", galleryGestureStroke({ kind: "clap", count: 3 })),
        act("jog", { to: to(0, 1.2), face: 0 }),
        act("pickUp", { prop: "ball", handle: "grip", hand: "right", lift: 0.15, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
        act("look", {
          recruit: "trunk",
          target: { type: "site", entity: "fen", site: "face" },
          rise: 0.35,
          hold: 2,
          fall: 0.35,
        }),
        act(
          "chestPass",
          {
            prepare: 0.37, attack: 0.24, follow: 0.22, hold: 0.85, relax: 0.34, depth: 0.025, pitch: 6,
            prop: "ball",
            at: { x: 0, y: 1.3, z: 3.45 },
            flightDuration: 0.42,
            marks: CHEST_PASS_MARKS,
          },
          { anchor: "chest" },
        ),
        // A defensive slide: one sideways step and its follow.
        act("sideShuffle", {
          travel: { x: 0.5, y: 0, z: 0 },
          leadSeconds: 0.3,
          followSeconds: 0.3,
        }),
        act(
          "highHandContest",
          {
            at: { x: 0, y: 1.9, z: 4 },
            prepare: 0.34, attack: 0.55, follow: 0.22, hold: 0.24, relax: 0.34, depth: 0.05, pitch: 7,
            ...CONTEST_MARKS,
          },
          {
            anchor: "contest",
            sync: {
              of: "chest",
              event: "stroke",
              align: "stroke",
              offset: 3.18,
            },
          },
        ),
        act("look", {
          recruit: "trunk",
          cue: "seen",
          target: worldFrame({ x: 0, y: 3.05, z: -0.474 }),
          rise: 0.35,
          hold: 0.8,
          fall: 0.35,
        }),
        act("gesture", galleryGestureStroke({ kind: "shakeHead" })),
      ]),
      person("fen", "m1", 2.4, 5.2, 270, [
        act("jog", { to: to(1.6, 6.6) }),
        act("jog", { to: to(0, 4), face: 180 }),
        act("gesture", galleryGestureStroke({ kind: "raiseHand", hand: "left" })),
        act(
          "stageCatch",
          {
            partner: { performer: "eli", action: "chest" },
            give: 1.15,
            ball: "ball",
            hands: ["left", "right"],
            intercept: 0.42,
          },
          {
            // Lower the signalling hand into the receiving pose before the pass.
            sync: { of: "chest", offset: -0.5 },

          },
        ),
        // Both players' strokes use the same pass cue. The ring centre is
        // 0.151 m of clearance and half the 0.45 m opening from the board.
        act(
          "setShot",
          {
            ...SET_SHOT_STROKE,
            prop: "ball",
            at: { x: 0, y: 3.05, z: -0.474 },
            flightDuration: 1.12,
          },
          {
            anchor: "basket-shot",
            sync: {
              of: "chest",
              event: "stroke",
              align: "stroke",
              offset: 3.18,
            },
          },
        ),
        act(
          "gesture",
          galleryGestureStroke({ kind: "fistPump", count: 3, pump: FIST_PUMP }),
        ),
      ]),
    ],
    [
      object("ball", "createSphericalBall", "basketball", 0, 1.69),
      {
        ...object("hoop", "createBasketballHoop", undefined, 0, -0.85, 0, 0, {
          ring: 0.45,
          thickness: 0.013,
          mass: 40,
        }),
        fixed: true,
      },
      {
        // The pier meets the back of the board, beside the ball's path.
        ...object("hoop-pier", "createWall", "low", 0.8, -0.962, 0, 1.5, {
          height: 0.43,
          length: 3,
          thickness: 0.2,
          mass: 600,
        }),
        fixed: true,
        rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
      },
    ],
  ),
  scene(
    {
      id: "vault-hall",
      title: "Vault hall",
      summary:
        "One gymnast tumbles a floor line; the other vaults the box twice onto a mat.",
      setting: "sport",
      roles: { eun: "gymnast", flo: "gymnast" },
      needs: [],
      view: "side",
    },
    "vault-hall",
    [
      person("eun", "f1", -3, -3.5, 90, [
        act("gesture", galleryGestureStroke({ kind: "raiseHand" })),
        act("tumble", { ...cartwheel("right", -3, -3.5, 90), blend: 0.15 }),
        act("tumble", { ...roundOff("right", -3, -1.89, 90), blend: 0.15 }),
        act("stand", { hold: 0.3 }),
        act("tumble", { ...frontHandspring("right", -0.8, -1.89, 270), blend: 0.15 }),
        act("handstand", {
          hold: 0.5,
          foldSeconds: 0.7,
          invertSeconds: 1.0,
          folded: HANDSTAND_FOLDED,
          inverted: HANDSTAND_INVERTED,
        }),
        act("gesture", galleryGestureStroke({ kind: "cheer" })),
      ]),
      person("flo", "f2", -1.5, 1, 90, [
        act("gesture", galleryGestureStroke({ kind: "raiseHand" })),
        act("tumble", { ...handspringVault("box", "mat"), blend: 0.15 }),
        act("jog", { to: to(-0.3, 2.2) }),
        act("jog", { to: to(-1.5, 1), face: 90 }),
        act("tumble", { ...handspringVault("box", "mat"), blend: 0.15 }),
        act("gesture", galleryGestureStroke({ kind: "raiseHand" })),
      ]),
    ],
    [
      { ...object("box", "createPlyoBox", "wood", 0, 1, 90, 0, { height: 0.6, width: 0.7, depth: 0.55, mass: 19 }), fixed: true },
      { ...object("mat", "createExerciseMat", "gym", 1.4, 1, 90), fixed: true },
    ],
  ),
  scene(
    {
      id: "swim-strokes",
      title: "Swim strokes",
      summary:
        "Five swimmers switch between breaststroke, backstroke, crawl, treading water and floating.",
      setting: "sport",
      roles: {
        hed: "swimmer",
        ivo: "swimmer",
        jul: "swimmer",
        kip: "swimmer",
        lum: "swimmer",
      },
      needs: [],
    },
    "swim-strokes",
    [
      person("hed", "f1", -1.2, -4.5, 0, [
        act("breaststroke", { count: 6, water: SWIM_POOL.water }),
        act("treadWater", { cycles: 3, water: SWIM_POOL.water }),
        act("backstroke", { count: 3, water: SWIM_POOL.water }),
      ]),
      person("ivo", "m1", 0, 4.5, 0, [
        act("backstroke", { count: 6, water: SWIM_POOL.water }),
        act("treadWater", { cycles: 2, water: SWIM_POOL.water }),
        act("frontCrawl", { count: 3, water: SWIM_POOL.water }),
      ]),
      // A surface stroke ends immersed, so treading and floating, which
      // start immersed, follow it directly.
      person("jul", "f2", 1.2, -4.5, 0, [
        act("breaststroke", { count: 2, water: SWIM_POOL.water }),
        act("treadWater", { cycles: 2, water: SWIM_POOL.water }),
        act("floating", { cycles: 3, water: SWIM_POOL.water }),
        act("treadWater", { cycles: 2, water: SWIM_POOL.water }),
        act("breaststroke", { count: 2, water: SWIM_POOL.water }),
      ]),
      person("kip", "m2", 2.4, -4.5, 0, [
        act("frontCrawl", { count: 6, water: SWIM_POOL.water }),
        act("treadWater", { cycles: 2, water: SWIM_POOL.water }),
        act("backstroke", { count: 3, water: SWIM_POOL.water }),
      ]),
      person("lum", "f1", 3.6, -4.5, 0, [
        act("frontCrawl", { count: 2, water: SWIM_POOL.water }),
        act("treadWater", { cycles: 3, water: SWIM_POOL.water }),
        act("frontCrawl", { count: 3, water: SWIM_POOL.water }),
        act("treadWater", { cycles: 5, water: SWIM_POOL.water }),
      ]),
    ],
    [
      object(
        "water",
        "createPoolWater",
        undefined,
        SWIM_POOL.x,
        SWIM_POOL.z,
        0,
        SWIM_POOL.water,
        {
          width: 3 * SWIM_POOL.edgeWidth,
          length: SWIM_POOL.length,
        },
      ),
      ...([-1, 1] as const).flatMap(
        (end: -1 | 1): ReturnType<typeof object>[] =>
          [-1, 0, 1].map(
            (segment: number): ReturnType<typeof object> =>
              object(
                `deck-${end < 0 ? "south" : "north"}-${segment + 2}`,
                "createPoolEdge",
                "deckEdge",
                SWIM_POOL.x + segment * SWIM_POOL.edgeWidth,
                SWIM_POOL.z + (end * SWIM_POOL.length) / 2,
                end < 0 ? 0 : 180,
                SWIM_POOL.water + SWIM_POOL.freeboard,
                {
                  width: SWIM_POOL.edgeWidth,
                  freeboard: SWIM_POOL.freeboard,
                  deck: 1,
                  ledge: 0.1,
                  recess: 0.1,
                  grip: 0.03,
                  mass: 3050,
                },
              ),
          ),
      ),
    ],
  ),
];

interface IShotVelocity {
  speed: number;
  lift: number;
}

interface ISwingWindow {
  leadSeconds: number;
  followSeconds: number;
}

interface IPoolLane {
  x: number;
  z: number;
  water: number;
  length: number;
  edgeWidth: number;
  freeboard: number;
}
