import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryTransform,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";

import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanExerciseKey,
  IAutoMovieMotionHumanHammerTurn,
  IAutoMovieMotionHumanPose,
  IAutoMovieVector3,
} from "@automovie/interface";
import type {
  AutoMovieMotionHumanFloor,
  AutoMovieMotionHumanMartialArt,
  AutoMovieMotionHumanSport,
  AutoMovieMotionHumanWorkout,
} from "@automovie/motions";

import { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";
import { galleryGestureStroke } from "../../motions/package/galleryGestureStroke";
import type { IScene } from "../structures/IScene";
import { CATCHER_GLOVE } from "./CATCHER_GLOVE";
import { FIST_PUMP } from "./FIST_PUMP";
import { INSTEP_KICK } from "./INSTEP_KICK";
import { READY_BOUNCE } from "./READY_BOUNCE";
import { SceneBuild } from "./SceneBuild";
import type { SceneBuildTypes } from "./SceneBuildTypes";
import { TAKE_OFF } from "./TAKE_OFF";
import { battingAddress, golfAddress, racketReady, racketSplit } from "./sportAddress";
import {
  BASEBALL_HIT,
  BASEBALL_PITCH,
  DRIVE_BALL,
  GOLF_DRIVE,
  GOLF_PUTT,
  GREEN_TOP,
  GROUND_CATCH,
  GROUND_CATCH_TIME,
  PITCH_AIR_TIME,
  PUTT_BALL,
} from "./sportImpact";
import { floorTumble } from "./tumblingCourse";

const { act, object, person, scene, to }: typeof SceneBuild = SceneBuild;

const IDENTITY_ROTATION = { x: 0, y: 0, z: 0, w: 1 } as const;

const UPRIGHT_POSE: IAutoMovieMotionHumanExerciseKey.IKey = {
  yaw: 0,
  pitch: 0,
  roll: 0,
  lift: 0,
  joints: {},
};

const TUCK_SHAPE: IAutoMovieMotionHumanExerciseKey.IShape = {
  trunk: { spine: [30, 0, 0], neck: 25 },
  both: { hip: 110, knee: 125 },
};

const FLOOR_ROLL: AutoMovieMotionHumanFloor.IRoll = {
  tuck: TUCK_SHAPE,
  crouch: 0.8,
  invert: 0.5,
  land: 0.5,
  rise: 1.0,
};

const HANDSTAND_FOLDED: IAutoMovieMotionHumanExerciseKey.IKey = {
  pitch: 120,
  roll: 0,
  yaw: 0,
  lift: 0,
  joints: { leftUpperArm: [120, 0, 0], rightUpperArm: [120, 0, 0] },
};

const TEAM_STROKE: AutoMovieMotionHumanSport.ITeamStroke = {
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

const CHEST_PASS_MARKS = {
  ready: { x: 0, y: -0.2, z: 0.31 },
  stroke: { x: 0, y: -0.25, z: 0.76 },
  strokeEnd: { x: 0.06, y: -0.25, z: 0.84 },
} as const;

function courtReadyHand(side: AutoMovieHumanSide): IAutoMovieMotionHumanEffectorGoal {
  const outward: number = side === "left" ? 0.3 : -0.3;
  return {
    effector: { type: "hand", side },
    target: {
      type: "proportional",
      of: { type: "place", name: "shoulder", side },
      x: { shares: { upperArm: outward, forearm: outward } },
      y: { shares: { upperArm: -0.22, forearm: -0.22 } },
      z: { shares: { upperArm: 0.44, forearm: 0.44 } },
    },
    track: "live",
  };
}

const COURT_READY_BASE = {
  hands: {
    left: courtReadyHand("left"),
    right: courtReadyHand("right"),
  },
  set: 0.3,
  relax: 0.3,
  depth: 0.04,
  pitch: 8,
} as const;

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

const FIST_BUMP_PARTICIPANTS = [
  { performer: "w1", action: "vl-bump-w1", side: "right", role: "initiator" },
  { performer: "w2", action: "vl-bump-w2", side: "right", role: "responder" },
] as const;

const MARTIAL_STEP: AutoMovieMotionHumanMartialArt.IStep = {
  lead: "left",
  target: {
    type: "proportional",
    of: { type: "site", site: "soleLeft" },
    axes: "heading",
    z: { metres: 0.45 },
  },
  lift: 0.06,
  shift: 0.35,
  enter: 0.45,
  ready: { posture: { trunk: { pitch: 4 } } },
  exit: 0.5,
  settle: 0.3,
};

const HORSE_STANCE_STEP: AutoMovieMotionHumanMartialArt.IStep = {
  lead: "left",
  target: {
    type: "proportional",
    of: { type: "site", site: "soleLeft" },
    axes: "heading",
    x: { metres: 0.35 },
  },
  lift: 0.06,
  shift: 0.35,
  enter: 0.45,
  ready: { posture: { both: { hip: 55, knee: 60 } } },
  exit: 0.5,
  settle: 0.3,
};

const FAST_WORKOUT_TEMPO = {
  eccentricDuration: 0.45,
  bottomPauseDuration: 0.05,
  concentricDuration: 0.45,
} as const;

function standingWorkout(
  kind: AutoMovieMotionHumanWorkout.Standing,
  count: number,
  effort: IAutoMovieMotionHumanPose.IBodyShape,
  side?: AutoMovieHumanSide,
): SceneBuild.Action {
  return act("workout", {
    kind,
    count,
    tempo: FAST_WORKOUT_TEMPO,
    pause: 0.05,
    effort,
    rest: "entered",
    ...(side === undefined ? {} : { side }),
  });
}

const ARM_CIRCLES_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  joints: {
    leftUpperArm: { flexion: 165, abduction: 20 },
    rightUpperArm: { flexion: 165, abduction: 20 },
  },
};

const LEG_SWINGS_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  joints: {
    rightUpperLeg: { flexion: 55 },
    rightLowerLeg: { flexion: 10 },
  },
};

const LOW_BLOCK_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  joints: {
    leftUpperArm: { flexion: 45, abduction: -15 },
    leftLowerArm: { flexion: 25 },
    rightUpperArm: { flexion: -20 },
    rightLowerArm: { flexion: 95 },
  },
};

const RISING_BLOCK_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  joints: {
    leftUpperArm: { flexion: 145, abduction: 15 },
    leftLowerArm: { flexion: 85 },
    rightUpperArm: { flexion: -20 },
    rightLowerArm: { flexion: 95 },
  },
};

function bounceBeats(
  count: number,
): SceneBuild.Action {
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
  return act("dance", {
    kind: "bounce",
    bpm: 120,
    lead: 0.4,
    beats: [first, ...rest],
    excursion: READY_BOUNCE,
  });
}

function shuffleStep(dx: number, dz: number): SceneBuild.Action {
  return act("sideShuffle", {
    travel: { x: dx, y: 0, z: dz },
    leadSeconds: 0.25,
    followSeconds: 0.25,
  });
}

function readyRacket(
  hold: number,
  implement?: string,
): AutoMovieMotionHumanSport.IRacket {
  const params = racketReady(hold, implement);
  if (!("address" in params)) {
    throw new Error("racketReady did not return an address position");
  }
  return { ...params, first: "right", hand: "right", lift: 0.05 };
}

function golfClubAddress(
  implement: string,
  hold: number,
): AutoMovieMotionHumanSport.IRacket {
  const params = golfAddress(implement, hold);
  if (!("address" in params)) {
    throw new Error("golfAddress did not return an address position");
  }
  return { ...params, first: "right", hand: "right", lift: 0.05 };
}

function batterAddress(bat: string): AutoMovieMotionHumanSport.IBaseball {
  const params = battingAddress(bat);
  if (params.kind !== "battingStance") {
    throw new Error("battingAddress did not return a batting stance");
  }
  return { ...params, first: "right", hand: "right", lift: 0.05 };
}

function worldFrame(position: IAutoMovieVector3): IAutoMovieMotionFrameTarget {
  return { type: "world", transform: { position, rotation: IDENTITY_ROTATION } };
}

/** Seat the real glove's wrist opening on the left hand, with its pocket on the palm side. */
function fielderGlove(): ReturnType<typeof object> {
  const gloveParams = { mass: 0.6, thickness: 0.07 } as const;
  const glove = ArchetypeRegistry.build("createGlove", { kind: "fielder", ...gloveParams }, 21);
  const opening = glove.affordance("hand").frame.translation;
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  // The canonical left hand has its fingers along +X and its palm toward -Y.
  const { rotation } = AutoMovieGeometryTransform.facing(zero, { x: 0, y: -1, z: 0 }, { x: 0, y: 0, z: 1 });
  return {
    ...object("fielder-glove", "createGlove", "fielder", 0, 0, 0, 0, gloveParams),
    worn: {
      subject: "fie",
      bone: "leftHand",
      offset: {
        position: AutoMovieGeometryVector3.scale(AutoMovieGeometryQuaternion.rotateVector(rotation, opening), -1),
        rotation,
      },
    },
  };
}

/**
 * Metres per second each ball-yard kick launches its ball, level: the scene's
 * choice, below the 18 to 35 m/s of a maximal instep kick (Kellis and Katis
 * 2007, J Sports Sci Med 6:154), as kicks about a yard rather than shots.
 */
const YARD_KICK_SPEED: number = 12;
// Each receiver meets the same timed flight that the sender prepares.
const YARD_THROW_SECONDS: number = 0.5;
const YARD_PASS_SECONDS: number = 0.6;

/**
 * Where the relay's outgoing runner holds the open right palm for the
 * upsweep, from the pelvis along the runner's root frame (`+X` left, `+Y` up,
 * `+Z` ahead, metres): beside and behind the right hip. No study places it;
 * it is the point the relay template's own test plays.
 */
const RELAY_PALM_RIGHT: IAutoMovieVector3 = { x: -0.2, y: 0.1, z: -0.3 };

/** The opposite lane receives with the same offset beside its left hip. */
const RELAY_PALM_LEFT: IAutoMovieVector3 = {
  ...RELAY_PALM_RIGHT,
  x: -RELAY_PALM_RIGHT.x,
};

/**
 * A two-foot leap to a floor spot, then the landing.
 *
 * The crouch, push and landing take `TAKE_OFF`'s timing, and the 0.3 m apex
 * is these scenes' choice.
 *
 * @param x The landing spot, world metres.
 * @param z The landing spot, world metres.
 * @param yaw The leaper's heading, degrees about +Y.
 * @param more The jump's timing, such as its sync to a partner's stroke.
 * @returns The jump and the landing.
 */
function leap(
  x: number,
  z: number,
  yaw: number,
  more: SceneBuildTypes.IActionOptions = {},
): ReturnType<typeof SceneBuild.act>[] {
  return [
    act(
      "aerialJump",
      { apex: 0.3, push: TAKE_OFF.push, to: spot(x, z, yaw) },
      more,
    ),
    act("land", { recover: TAKE_OFF.recover }),
  ];
}

/**
 * A standing tucked salto to a floor spot, forward or back, then the landing.
 *
 * The 0.7 m apex, half-second push and 90-degree crouch match the tucked
 * somersault and its travelling variant in the aerial jump tests.
 *
 * @param way The salto's row: head forward or back.
 * @param x The landing spot, world metres.
 * @param z The landing spot, world metres.
 * @param yaw The gymnast's heading, degrees about +Y.
 * @returns The salto and the landing.
 */
function salto(
  way: "frontSalto" | "backSalto",
  x: number,
  z: number,
  yaw: number,
): ReturnType<typeof SceneBuild.act>[] {
  return [
    act(way, {
      apex: 0.7,
      push: 0.5,
      depth: 90,
      shape: TUCK_SHAPE,
      to: spot(x, z, yaw),
    }),
    act("land", { recover: TAKE_OFF.recover }),
  ];
}

/**
 * A floor spot a jump comes down on, facing a heading, as a world frame.
 *
 * @param x World metres.
 * @param z World metres.
 * @param yaw The heading, degrees about +Y.
 * @returns The frame target.
 */
function spot(
  x: number,
  z: number,
  yaw: number,
): IAutoMovieMotionFrameTarget {
  const half: number = (yaw * Math.PI) / 360;
  return {
    type: "world",
    transform: {
      position: { x, y: 0, z },
      rotation: { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) },
    },
  };
}

/** The planted circle mark and accelerating heel-ball turns for each throw. */
function hammerTurn(count: number, release: boolean): AutoMovieMotionHumanSport.IHammer {
  const posture = (yaw: number, pitch: number): IAutoMovieMotionHumanExerciseKey.IKey => ({
    yaw, pitch, roll: 0, lift: 0,
    joints: {
      leftUpperArm: [47, 30, 0], rightUpperArm: [50, -35, -45],
      leftLowerArm: [28, 0, 0], rightLowerArm: [60, 0, 0],
      leftUpperLeg: [13, 0, 0], rightUpperLeg: [16, 0, 0],
      leftLowerLeg: [23, 0, 0], rightLowerLeg: [26, 0, 0],
      leftFoot: [10, 0, 0], rightFoot: [10, 0, 0],
    },
  });
  // Rigid left-foot heel-ball cyclotron across the circle: at `ball_i` the
  // foot faces `-156 deg`, placing the ball `L` ahead of the heel along that
  // heading; pivoting on the ball back to `0 deg` places the next heel `L`
  // behind that ball, and the right foot plants at its standing offset.
  const footLen: number = 0.2236;
  const ballYawRad: number = (-156 * Math.PI) / 180;
  const ballDx: number = footLen * Math.sin(ballYawRad);
  const ballDz: number = footLen * Math.cos(ballYawRad);
  const stepDx: number = ballDx;
  const stepDz: number = ballDz - footLen;
  const startHeelX: number = 0.0905;
  const startHeelZ: number = -0.0675;
  const makeTurn = (index: number): IAutoMovieMotionHumanHammerTurn.ITurn => {
    const yaw: number = -360 * index;
    const pace: number = release ? 1 - index * 0.12 : 1;
    const hx: number = startHeelX + index * stepDx;
    const hz: number = startHeelZ + index * stepDz;
    const bx: number = hx + ballDx;
    const bz: number = hz + ballDz;
    const nextHx: number = hx + stepDx;
    const nextHz: number = hz + stepDz;
    return {
      heel: { seconds: 0.38 * pace, posture: posture(yaw - 156, 16), target: spot(hx, hz, yaw - 65) },
      ball: { seconds: 0.38 * pace, posture: posture(yaw - 316, 13), target: spot(bx, bz, yaw - 242) },
      plant: { seconds: 0.16 * pace, posture: posture(yaw - 360, 11), target: spot(nextHx - 0.181, nextHz + 0.149, yaw - 360) },
    };
  };
  const firstTurn = makeTurn(0);
  const restTurns: IAutoMovieMotionHumanHammerTurn.ITurn[] = [];
  for (let i = 1; i < count; i++) restTurns.push(makeTurn(i));
  return {
    pivot: "left",
    windup: { seconds: 0.62, posture: posture(0, 14) },
    turns: [firstTurn, ...restTurns],
    release,
    recovery: { seconds: 0.68, posture: posture(-360 * count - (release ? 36 : 0), 6) },
    ...(release ? {
      implement: {
        prop: "hammer", hand: "right", support: "handle",
        freedom: { type: "cylinder", axis: { x: 1, y: 0, z: 0 } },
      },
    } : {}),
  };
}

/** The sport scenes of #3392: games, athletics, gymnastics and forms. */
export const SCENES_GAMES: readonly IScene[] = [
  scene(
    {
      id: "tennis-rally",
      title: "Tennis feed",
      summary:
        "A feeder hand-feeds a ball over the net and the receiver drives it back with a forehand.",
      setting: "sport",
      roles: { ana: "receiver", bea: "feeder" },
      needs: [],
      view: "three-quarter",
      distance: 13.7,
    },
    "tennis",
    [
      person("bea", "f2", 0, 6, 180, [
        act("pickUp", {
          prop: "tennis-ball",
          hand: "left",
          handle: "grip",
          lift: 0.14,
        }),
        act("pickUp", {
          prop: "bea-racket",
          hand: "right",
          handle: "grip",
          lift: 0.1,
          use: { tip: "sweetSpot", line: "oblique" },
        }),
        act("stand", { hold: 1.5 }),
        act(
          "ballSport",
          {
            ...TEAM_STROKE,
            kind: "handballThrow",
            hand: "left",
            prop: "tennis-ball",
            at: { x: -0.81, y: 1.28, z: 0.55 },
            flightDuration: 0.85,
          },
          { anchor: "tennis-feed" },
        ),
        act("racket", readyRacket(0.4, "bea-racket")),
        shuffleStep(-0.14, 0),
        shuffleStep(0.14, 0),
        act("racket", readyRacket(0.4, "bea-racket")),
        shuffleStep(0.14, 0),
        shuffleStep(-0.14, 0),
        act("racket", readyRacket(0.4, "bea-racket")),
      ]),
      person("ana", "f1", 0, 0, 0, [
        act("pickUp", {
          prop: "ana-racket",
          hand: "right",
          handle: "grip",
          lift: 0.11,
          use: { tip: "sweetSpot", line: "oblique" },
        }),
        act("racket", readyRacket(0.25, "ana-racket")),
        shuffleStep(-0.14, 0),
        shuffleStep(0.14, 0),
        act("splitStep", { split: racketSplit(), hand: "right", implement: "ana-racket" }),
        act(
          "forehand",
          {
            tool: "ana-racket",
            ball: "tennis-ball",
            hand: "right",
            target: {
              kind: "point",
              frame: "world",
              at: { x: 0.8, y: 0, z: 5.6 },
            },
            impact: 0.55,
            recovery: 0.4,
            speed: 8.9,
            contactSpeed: 21,
            follow: 0.45,
          },
          {
            anchor: "tennis-return",
            sync: { of: "tennis-feed", event: "stroke", offset: 0.85 - 0.55 },
          },
        ),
        shuffleStep(-0.14, 0),
        shuffleStep(0.14, 0),
        act("racket", readyRacket(0.4, "ana-racket")),
        act("splitStep", { split: racketSplit(), hand: "right", implement: "ana-racket" }),
        shuffleStep(0.14, 0),
        shuffleStep(-0.14, 0),
      ]),
    ],
    [
      // A bench beside each player, its seat 0.44 m up, holds the racket
      // lying along it, its grip toward the player; the feeder's also holds the
      // ball beside the grip.
      {
        ...object("ana-bench", "createBench", "flat", -0.36, 0.75, 0, 0, {
          height: 0.44,
        }),
        fixed: true,
      },
      {
        ...object("bea-bench", "createBench", "flat", 0.35, 5.2, 0, 0, {
          height: 0.44,
        }),
        fixed: true,
      },
      {
        ...object(
          "ana-racket",
          "createRacket",
          "tennis",
          -0.36,
          0.19,
          0,
          0.452,
        ),
        rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
      },
      {
        ...object("bea-racket", "createRacket", "tennis", 0.35, 5.76, 0, 0.452),
        rotation: { x: -Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
      },
      object(
        "tennis-ball",
        "createSphericalBall",
        "tennis",
        0.25,
        5.76,
        0,
        0.474,
      ),
      {
        ...object("court-net", "createTennisNet", undefined, 0, 3),
        fixed: true,
      },
    ],
  ),
  scene(
    {
      id: "at-bat",
      title: "At bat",
      summary:
        "A pitcher winds up and throws overarm to the plate; the batter, set in his stance, swings and drives it into the field, where the shortstop charges the ground ball; the catcher holds her crouch behind the plate.",
      setting: "sport",
      roles: { pit: "pitcher", batter: "batter", cat: "catcher", fie: "fielder" },
      needs: [],
      view: "side",
    },
    "baseball",
    [
      person("pit", "m2", 0, 6, 180, [
        act("pickUp", { prop: "baseball", hand: "right", handle: "grip", lift: 0.1 }),
        act("stand", { hold: 2.8 }),
        act("pass", BASEBALL_PITCH, { anchor: "pit" }),
      ]),
      // A right-handed batter faces the plate from its first-base side, the
      // bat taken up from beside his back foot.
      person("batter", "m1", 1.08, 0.7, 270, [
        act("pickUp", {
          prop: "bat",
          hand: "right",
          handle: "primaryGrip",
          lift: 0.05,
          use: { tip: "strike", line: "square" },
        }),
        act("baseball", batterAddress("bat")),
        act(
          "baseballHit",
          BASEBALL_HIT,
          {
            anchor: "hit",
            sync: { of: "pit", event: "release", align: "impact", offset: PITCH_AIR_TIME },
          },
        ),
      ]),
      person("cat", "f2", 0, 0, 0, [
        act("catcherCrouch", {
          throwing: "right",
          set: 0.45,
          hold: 4,
          glove: CATCHER_GLOVE,
        }),
      ]),
      // Face back along the drive. Leave the glove ahead of the crouch
      // and to the fielder's left on the first hop.
      person("fie", "f1", GROUND_CATCH.x + 0.06, GROUND_CATCH.z + 0.42, 164, [
        act("stand", { hold: 1 }),
        act(
          "fieldGrounder",
          {
            set: 0.5, hold: 1.8, relax: 0.5, side: "left", knee: 90, pitch: 35,
            grounder: { ball: "baseball", partner: { performer: "batter", action: "hit" }, glove: "fielder-glove" },
          },
          {
            sync: { of: "hit", event: "impact", align: "ready", offset: GROUND_CATCH_TIME },

          },
        ),
      ]),
    ],
    [
      // The staged turf gives the batted ball a low hop for the fielder.
      object("baseball", "createSphericalBall", "baseball", 0.22, 5.8, 0, 0, { restitution: 0.34 }),
      object("bat", "createBaseballBat", undefined, 0.78, 0.45),
      fielderGlove(),
    ],
  ),
  scene(
    {
      id: "volleyball",
      title: "Volleyball rehearsal",
      summary:
        "Four players rehearse digs, overhead sets, arm swings and timed jumps.",
      setting: "sport",
      roles: { v1: "libero", v2: "setter", v3: "hitter", v4: "blocker" },
      needs: [],
    },
    "volleyball",
    [
      // The libero waits with both hands apart and open between digs.
      person("v1", "f1", -1, -1, 0, [
        act("ballSport", { kind: "ready", hold: 0.8, ...COURT_READY_BASE }),
        act("volleyDig", TEAM_STROKE, { anchor: "vb-dig1" }),
        // Give the setter the same reset beat between all three exchanges.
        act("ballSport", { kind: "ready", hold: 1.3, ...COURT_READY_BASE }),
        act("volleyDig", TEAM_STROKE, { anchor: "vb-dig2" }),
        act("ballSport", { kind: "ready", hold: 1.3, ...COURT_READY_BASE }),
        act("volleyDig", TEAM_STROKE, { anchor: "vb-dig3" }),
        act("ballSport", { kind: "ready", hold: 1.4, ...COURT_READY_BASE }),
        act("gesture", galleryGestureStroke({ kind: "fistPump", count: 2, pump: FIST_PUMP })),
      ]),
      person("v2", "f2", 0, 0, 0, [
        act("ballSport", { kind: "ready", hold: 0.8, ...COURT_READY_BASE }),
        act("stand", { hold: 1.5 }),
        act(
          "volleySet",
          TEAM_STROKE,
          {
            anchor: "vb-set1",
            sync: { of: "vb-dig1", event: "stroke", offset: 0.15 },
          },
        ),
        bounceBeats(1),
        act("stand", { hold: 1.5 }),
        act(
          "volleySet",
          TEAM_STROKE,
          {
            anchor: "vb-set2",
            sync: { of: "vb-dig2", event: "stroke", offset: 0.15 },
          },
        ),
        bounceBeats(1),
        act("stand", { hold: 1.5 }),
        act(
          "volleySet",
          TEAM_STROKE,
          {
            anchor: "vb-set3",
            sync: { of: "vb-dig3", event: "stroke", offset: 0.15 },
          },
        ),
        act("stand", { hold: 0.3 }),
        act("ballSport", { kind: "ready", hold: 0.7, ...COURT_READY_BASE }),
        act("gesture", galleryGestureStroke({ kind: "cheer" })),
      ]),
      person("v3", "m1", 1, 0.2, 0, [
        bounceBeats(5),
        act("stand", { hold: 1.5 }),
        act(
          "ballSport",
          { kind: "volleyballSpike", ...TEAM_STROKE },
          {
            anchor: "vb-spike1",
            sync: { of: "vb-set1", event: "stroke", offset: 0.65 },
          },
        ),
        shuffleStep(0, -0.35),
        bounceBeats(2),
        act("stand", { hold: 1.5 }),
        act(
          "ballSport",
          { kind: "volleyballSpike", ...TEAM_STROKE },
          {
            anchor: "vb-spike2",
            sync: { of: "vb-set2", event: "stroke", offset: 0.65 },
          },
        ),
        shuffleStep(0, -0.35),
        bounceBeats(2),
        act("stand", { hold: 1.5 }),
        act(
          "ballSport",
          { kind: "volleyballSpike", ...TEAM_STROKE },
          {
            anchor: "vb-spike3",
            sync: { of: "vb-set3", event: "stroke", offset: 0.65 },
          },
        ),
        shuffleStep(0, -0.35),
        act("gesture", galleryGestureStroke({ kind: "fistPump", count: 3, pump: FIST_PUMP })),
      ]),
      person("v4", "m2", 1.5, 2.6, 180, [
        bounceBeats(5),
        act("stand", { hold: 1.5, sway: 0 }),
        // The block's apex meets the spike: the feet leave the 0.25 s a 0.3 m
        // rise takes, sqrt(2 apex / g), before the spiker's stroke.
        ...leap(1.5, 2.4, 180, {
          sync: {
            of: "vb-spike1",
            event: "stroke",
            align: "takeoff",
            offset: -0.25,
          },
        }),
        shuffleStep(0, 0.35),
        bounceBeats(1),
        act("stand", { hold: 1, sway: 0 }),
        ...leap(1.5, 2.4, 180, {
          sync: {
            of: "vb-spike2",
            event: "stroke",
            align: "takeoff",
            offset: -0.25,
          },
        }),
        shuffleStep(0, 0.35),
        bounceBeats(1),
        act("stand", { hold: 1, sway: 0 }),
        ...leap(1.5, 2.4, 180, {
          sync: {
            of: "vb-spike3",
            event: "stroke",
            align: "takeoff",
            offset: -0.25,
          },
        }),
        act("rest", { left: "hip", right: "hip", hold: 1 }),
        act("dontKnow"),
      ]),
    ],
  ),
  scene(
    {
      id: "penalty",
      title: "Penalty",
      summary:
        "A kicker scores high past a keeper diving the wrong way; a defender slides in late.",
      setting: "sport",
      roles: { kic: "kicker", kee: "goalkeeper", def: "defender" },
      needs: [],
    },
    "penalty",
    [
      person("kic", "m1", 0, 0, 0, [
        act("walk", { to: to(0, -1), face: 0 }),
        act("rest", { left: "hip", right: "hip", hold: 1.8 }),
        act("look", {
          target: { type: "site", entity: "kee", site: "face" },
          rise: 0.3,
          hold: 0.6,
          fall: 0.3,
        }),
        bounceBeats(4),
        act("stand", { hold: 0.9 }),
        act("run", { to: to(0, 1), pace: "sprint" }),
        act(
          "kickRight",
          {
            ball: "ball",
            target: {
              kind: "point",
              frame: "world",
              at: { x: 1.7, y: 0.9, z: 11.4 },
            },
            speed: 22,
            lift: 4,
            contactSpeed: 22,
            follow: 0.3,
            ...INSTEP_KICK,
          },
          { anchor: "pen-kick" },
        ),
        act("gesture", galleryGestureStroke({ kind: "fistPump", count: 1, pump: FIST_PUMP })),
      ]),
      person("kee", "m2", 0, 11, 180, [
        bounceBeats(3),
        shuffleStep(-0.35, 0),
        shuffleStep(0.35, 0),
        bounceBeats(3),
        shuffleStep(0.35, 0),
        shuffleStep(-0.35, 0),
        act("crouch", {
          depth: { type: "knee", degrees: 70 },
          pitch: 18,
          descend: 0.35,
          hold: 0.3,
          ascend: 0.35,
        }),
        act("stand", { hold: 4.5, sway: 0 }),
        act(
          "goalkeeperDiveLeft",
          { feet: "both", push: 0.2, velocity: { x: -2.35, y: 1.2, z: -0.14 }, friction: 0.55, settle: 0.62 },
          { sync: { of: "pen-kick", event: "stroke", offset: 0.1 } },
        ),
      ]),
      person("def", "f1", 3, 3, 349, [
        bounceBeats(4),
        act("rest", { left: "hip", right: "hip", hold: 1.2 }),
        bounceBeats(4),
        act("stand", { hold: 4.5 }),
        act(
          "run",
          { to: to(2.2, 7), pace: "sprint" },
          { sync: { of: "pen-kick", event: "start" }, until: { type: "event", event: "leftHeelStrike2" } },
        ),
        act("slidingTackle", {
          feet: "left", side: "right", lean: 0.12, push: 0.14,
          velocity: { x: -0.35, y: 0.4, z: 3.5 }, friction: 0.56, settle: 0.95,
        }),
      ]),
    ],
    // The ball on the spot, ahead of where the kicker's run ends.
    [object("ball", "createSphericalBall", "football", 0, 1.3)],
  ),
  scene(
    {
      id: "golf",
      title: "Golf",
      summary:
        "One golfer takes his driver, addresses the ball and drives it down the fairway; another reads the green and holes her putt.",
      setting: "sport",
      roles: { g1: "golfer", g2: "golfer" },
      needs: [],
    },
    "golf",
    [
      // A right-hander faces +Z across the line, the target to his left
      // (+X); the ball sits off his left heel.
      person("g1", "m1", -1, 0, 0, [
        act("pickUp", {
          prop: "driver",
          hand: "right",
          handle: "primaryGrip",
          lift: 0.05,
          use: { tip: "head", line: "forearm" },
        }),
        act("racket", golfClubAddress("driver", 0.8)),
        act("golfDrive", GOLF_DRIVE),
        // Turn down the line before looking beyond the head's field of view.
        act("turnInPlace", { facing: { type: "yaw", yaw: 90 }, seconds: 5 }),
        act("look", {
          target: worldFrame({ x: 40, y: 15, z: 0.6 }),
          rise: 0.35,
          hold: 0.9,
          fall: 0.35,
        }),
      ]),
      // On the green she crouches behind the ball to read the line, then
      // addresses it and rolls it into the cup.
      {
        ...person("g2", "f1", 2.35, 1.1, 0, [
          // Read the line with both hands free to brace on the knees.
          act("crouch", {
            depth: { type: "knee", degrees: 145 },
            pitch: 25,
            descend: 0.5,
            hold: 1.2,
            ascend: 0.5,
          }),
          act("pickUp", {
            prop: "putter",
            hand: "right",
            handle: "primaryGrip",
            lift: 0.05,
            use: { tip: "head", line: "forearm" },
          }),
          act("racket", golfClubAddress("putter", 0.6)),
          act("golfPutt", GOLF_PUTT),
          act("turnInPlace", { facing: { type: "yaw", yaw: 90 }, seconds: 5 }),
          act("look", {
            target: { type: "site", entity: "green", site: "cup" },
            rise: 0.35,
            hold: 0.8,
            fall: 0.35,
          }),
        ]),
        y: GREEN_TOP,
      },
    ],
    [
      // Each club stands on its sole beside its golfer's right foot.
      object("driver", "createGolfClub", "driver", -1.35, 0.25),
      {
        ...object("tee", "createGolfTee", undefined, DRIVE_BALL.x, DRIVE_BALL.z, 0, 0, { height: DRIVE_BALL.y }),
        fixed: true,
      },
      object("golfBall", "createBall", "golf", DRIVE_BALL.x, DRIVE_BALL.z, 0, DRIVE_BALL.y),
      { ...object("green", "createPuttingGreen", undefined, 3.4, 1.5, 0, GREEN_TOP), fixed: true },
      object("putter", "createGolfClub", "putter", 2.05, 1.2, 0, GREEN_TOP),
      object("puttBall", "createBall", "golf", PUTT_BALL.x, PUTT_BALL.z, 0, PUTT_BALL.y),
    ],
  ),
  scene(
    {
      id: "gymnastics-hall",
      title: "Gymnastics hall",
      summary:
        "Three gymnasts tumble: cartwheels and handsprings, rolls and a handstand, leaps and saltos.",
      setting: "sport",
      roles: { g1: "gymnast", g2: "gymnast", g3: "gymnast" },
      needs: [],
      view: "side",
    },
    "gymnastics",
    [
      person("g1", "f1", -3, -2, 90, [
        act("tumble", { ...floorTumble("cartwheel", "left", -3, -2, 90), blend: 0.15 }),
        act("tumble", { ...floorTumble("roundOff", "left", -3, -3.61, 90), blend: 0.15 }),
        act("tumble", { ...floorTumble("frontHandspring", "left", -0.8, -3.61, 270), blend: 0.15 }),
        act("gesture", galleryGestureStroke({ kind: "cheer" })),
        act("tumble", { ...floorTumble("cartwheel", "right", -3, -3.61, 270), blend: 0.15 }),
        act("tumble", { ...floorTumble("roundOff", "right", -3, -5.22, 270), blend: 0.15 }),
        act("tumble", { ...floorTumble("frontHandspring", "right", -5.2, -5.22, 90), blend: 0.15 }),
        act("gesture", galleryGestureStroke({ kind: "cheer" })),
      ]),
      person("g2", "f2", -3, 1, 90, [
        act("forwardRoll", FLOOR_ROLL),
        act("backwardRoll", FLOOR_ROLL),
        act("handstand", {
          hold: 0.5,
          foldSeconds: 0.7,
          invertSeconds: 1.0,
          folded: HANDSTAND_FOLDED,
        }),
        act("stand", { hold: 0.3 }),
        act("forwardRoll", FLOOR_ROLL),
        act("walk", { to: to(-2, 1), face: 90 }),
        act("tumble", { ...floorTumble("cartwheel", "right", -2, 1, 90), blend: 0.15 }),
        act("gesture", galleryGestureStroke({ kind: "cheer" })),
      ]),
      // Each standing salto travels about a metre ahead or 0.7 m back, the
      // scene's choice: a stand carries the body little, unlike a run-up.
      person("g3", "m1", -3, 4, 90, [
        ...leap(-1.5, 4, 90),
        ...salto("backSalto", -2.2, 4, 90),
        ...salto("frontSalto", -1.2, 4, 90),
        ...leap(0.3, 4, 90),
        ...salto("frontSalto", 1.3, 4, 90),
        ...salto("backSalto", 0.6, 4, 90),
        act("tumble", { ...floorTumble("cartwheel", "right", 0.6, 4, 90), blend: 0.15 }),
        act("tumble", { ...floorTumble("roundOff", "right", 0.6, 5.61, 90), blend: 0.15 }),
        act("gesture", galleryGestureStroke({ kind: "cheer" })),
      ]),
    ],
  ),
  scene(
    {
      id: "high-jump",
      title: "High jump and sprint",
      summary:
        "A jumper warms up and clears the bar with a Fosbury flop; a sprinter dashes and cheers.",
      setting: "sport",
      roles: { hj: "high jumper", pv: "sprinter" },
      needs: [],
      view: "three-quarter",
    },
    "jumps",
    [
      person("hj", "f1", -4, -1.5, 90, [
        standingWorkout("legSwings", 4, LEG_SWINGS_EFFORT, "right"),
        act("stand", { hold: 0.3 }),
        standingWorkout("armCircles", 1, ARM_CIRCLES_EFFORT),
        act("stand", { hold: 1 }),
        act("gestureClap", {}, { anchor: "hj-clap" }),
        // The approach meets the bar on a curve, then passes the right
        // footfall as the jump's planted entry.
        act(
          "run",
          {
            to: to(-0.62, 0.3),
            via: [to(-3.2, -1.25), to(-2.1, -0.86), to(-1.35, -0.28)],
            pace: "run",
          },
          { until: { type: "event", event: "rightHeelStrike2" } },
        ),
        act(
          "fosburyFlop",
          {
            takeoffFoot: "right",
            // This athlete's authored launch and the mat's response. The
            // flight solver fits the arrival against the real receiving face.
            push: 0.16,
            velocity: { x: 3.8, y: 4.6, z: 0.15 },
            twists: 0.5,
            arch: { trunk: { pitch: -15 } },
            bar: "bar",
            mat: { type: "site", entity: "mat", site: "surface" },
            frequency: 5,
            travel: 0.3,
            absorb: 0.45,
          },
          { anchor: "hj-flop" },
        ),
      ]),
      person("pv", "m1", -4, 4, 90, [
        standingWorkout("armCircles", 2, ARM_CIRCLES_EFFORT),
        act("athletics", { ...SPRINT_START, hold: 1 }),
        act("run", { to: to(1, 4), pace: "sprint" }),
        act("stand", { hold: 2 }),
        act("gestureClap", {}, { sync: { of: "hj-clap" } }),
        act("look", {
          target: { type: "site", entity: "hj", site: "face" },
          cue: "seen",
          rise: 0.35,
          hold: 1.3,
          fall: 0.35,
        }),
        act(
          "gesture",
          galleryGestureStroke({ kind: "fistPump", count: 2, pump: FIST_PUMP }),
          { sync: { of: "hj-flop", event: "touchdown" } },
        ),
      ]),
    ],
    // The +X flight reaches the crossbar near its apex, just ahead of the mat.
    [
      {
        ...object("bar", "createHighJump", "highJump", 0, 0, 90, 0, {
          height: 1.4,
        }),
        fixed: true,
      },
      object("mat", "createLandingMat", "highJump", 2.2, 0, 90),
    ],
  ),
  scene(
    {
      id: "relay",
      title: "Relay",
      summary:
        "Four runners pass a mimed baton down the track, and the anchor runs it in and celebrates.",
      setting: "sport",
      roles: {
        r1: "first leg",
        r2: "second leg",
        r3: "third leg",
        r4: "anchor",
      },
      needs: [],
      view: "side",
    },
    "relay",
    [
      // Each pass is run as both runners sprint off together over a 10 m leg
      // in adjacent lanes, timed so the outgoing palm lies squarely inside the
      // incoming runner's reach across all body and proficiency takes.
      person("r1", "m1", -7, 0, 90, [
        act("athletics", { ...SPRINT_START, hold: 1.3 }),
        act(
          "sprint",
          { to: to(3, 0) },
          {
            anchor: "rl-leg1",
            over: [
              act("relayIncoming", {
                partner: "r2",
                time: 3.9,
                hand: "right",
                partnerHand: "left",
              }),
            ],
          },
        ),
        act("jog", { to: to(4.5, -1.4), face: 90 }),
        act("rest", { left: "hip", right: "hip", hold: 1.8 }),
        act("walk", { to: to(8, -1.4), face: 90 }),
        act("gesture", galleryGestureStroke({ kind: "fistPump", count: 2, pump: FIST_PUMP })),
      ]),
      person("r2", "f1", -6.96, 0.42, 90, [
        // The receiver is on their feet before the first runner starts.
        act("stand", { hold: 0.5 }),
        act(
          "sprint",
          { to: to(3.04, 0.42) },
          {
            sync: { of: "rl-leg1", event: "start" },
            over: [
              act("relayOutgoing", {
                partner: "r1",
                time: 3.9,
                hand: "left",
                palm: RELAY_PALM_LEFT,
              }),
            ],
          },
        ),
        act(
          "sprint",
          { to: to(13.04, 0.42) },
          {
            anchor: "rl-leg2",
            over: [
              act("relayIncoming", {
                partner: "r3",
                time: 6.25,
                hand: "left",
                partnerHand: "right",
              }),
            ],
          },
        ),
        act("jog", { to: to(14.54, 2), face: 90 }),
        act("rest", { left: "hip", right: "hip", hold: 1.8 }),
        act("walk", { to: to(18.34, 2), face: 90 }),
      ]),
      person("r3", "m2", 3.39, 0, 90, [
        standingWorkout("armCircles", 1, ARM_CIRCLES_EFFORT),
        act("stand", { hold: 0.5 }),
        act(
          "sprint",
          { to: to(13.39, 0) },
          {
            sync: { of: "rl-leg2", event: "start" },
            over: [
              act("relayOutgoing", {
                partner: "r2",
                time: 6.25,
                hand: "right",
                palm: RELAY_PALM_RIGHT,
              }),
            ],
          },
        ),
        act(
          "sprint",
          { to: to(23.39, 0) },
          {
            anchor: "rl-leg3",
            over: [
              act("relayIncoming", {
                partner: "r4",
                time: 8.15,
                hand: "right",
                partnerHand: "left",
              }),
            ],
          },
        ),
        act("jog", { to: to(24.89, -1.4), face: 90 }),
        act("rest", { left: "hip", right: "hip", hold: 1.8 }),
        act("walk", { to: to(26.19, -1.4), face: 90 }),
      ]),
      person("r4", "f2", 13.88, 0.42, 90, [
        standingWorkout("armCircles", 1, ARM_CIRCLES_EFFORT),
        standingWorkout("legSwings", 1, LEG_SWINGS_EFFORT, "right"),
        act("stand", { hold: 0.5 }),
        act(
          "sprint",
          { to: to(27.88, 0.42) },
          {
            sync: { of: "rl-leg3", event: "start" },
            over: [
              act("relayOutgoing", {
                partner: "r3",
                time: 8.15,
                hand: "left",
                palm: RELAY_PALM_LEFT,
              }),
            ],
          },
        ),
        act("gesture", galleryGestureStroke({ kind: "fistPump", count: 2, pump: FIST_PUMP })),
        act("gesture", galleryGestureStroke({ kind: "cheer" })),
      ]),
    ],
  ),
  scene(
    {
      id: "victory-lap",
      title: "Victory lap",
      summary:
        "The winner celebrates and bumps fists with the runner-up; the third grips his shoulder.",
      setting: "sport",
      roles: { w1: "winner", w2: "runner-up", w3: "third" },
      needs: [],
    },
    "victory",
    [
      person("w1", "m1", 0, -5, 0, [
        act("jog", { to: to(0, 0), face: 0 }),
        act("gesture", galleryGestureStroke({ kind: "fistPump", count: 3, pump: FIST_PUMP })),
        act("gesture", galleryGestureStroke({ kind: "cheer" })),
        act(
          "fistBump",
          {
            approach: 0.35,
            hold: 0.25,
            withdraw: 0.35,
            width: 0.08,
            role: "initiator",
            participants: FIST_BUMP_PARTICIPANTS,
          },
          { anchor: "vl-bump-w1" },
        ),
        act("gestureWave", { count: 3 }),
        act("gesture", galleryGestureStroke({ kind: "fistPump", count: 2, pump: FIST_PUMP })),
      ]),
      // The third keeps his distance until he comes in for the hand on the
      // shoulder.
      person("w2", "f1", 0.8, 0.3, 300, [
        act("rest", { left: "hip", right: "hip", hold: 1.6 }),
        act("gestureClap"),
        act("rest", { left: "hip", right: "hip", hold: 1.6 }),
        act("gestureClap"),
        act("rest", { left: "hip", right: "hip", hold: 1.2 }),
        act(
          "fistBump",
          {
            approach: 0.35,
            hold: 0.25,
            withdraw: 0.35,
            width: 0.08,
            role: "responder",
            participants: FIST_BUMP_PARTICIPANTS,
          },
          { anchor: "vl-bump-w2" },
        ),
        act("thumbsUp"),
        act("rest", { left: "hip", right: "hip", hold: 1.6 }),
        act("gestureClap"),
      ]),
      person("w3", "m2", -1.6, 0.05, 90, [
        act("rest", { left: "behindHead", right: "behindHead", hold: 0.8 }),
        act("walk", { to: to(-0.56, 0.05), face: 90 }),
        act("firmPress", {
          side: "right",
          approach: 0.35,
          hold: 0.6,
          withdraw: 0.35,
          target: { type: "site", entity: "w1", site: "shoulderRight" },
        }),
        shuffleStep(-0.35, 0),
        shuffleStep(-0.35, 0),
        act("gestureClap"),
        act("rest", { left: "hip", right: "hip", hold: 1.2 }),
        act("thumbsUp"),
        act("gestureClap"),
      ]),
    ],
  ),
  scene(
    {
      id: "ball-yard",
      title: "Ball yard",
      summary:
        "A catcher takes a throw and passes it to a kicker, who lets it down and cheers his second kick.",
      setting: "sport",
      roles: { th: "thrower", ca: "catcher", ki: "kicker" },
      needs: [],
    },
    "ball-yard",
    [
      person("th", "m1", 0, 0, 0, [
        act("pickUp", { prop: "handball", handle: "grip", hand: "right", lift: 0.08 }),
        act(
          "ballSport",
          {
            ...TEAM_STROKE,
            kind: "handballThrow",
            hand: "right",
            prop: "handball",
            at: { x: 0, y: 1.3, z: 4.45 },
            flightDuration: YARD_THROW_SECONDS,
          },
          { anchor: "th" },
        ),
        act("run", { to: to(0, 1.6), pace: "jog" }),
        act("gestureBeckon"),
        ...leap(0, 1.8, 0),
        act("jog", { to: to(-1.5, 2.6), face: 45 }),
        act("gesture", galleryGestureStroke({ kind: "fistPump", count: 3, pump: FIST_PUMP })),
        act("walk", { to: to(-0.4, 1.8), face: 0 }),
      ]),
      person("ca", "f1", 0, 5, 180, [
        act(
          "catchObject",
          { partner: { performer: "th", action: "th" }, give: 1.15, ball: "handball", intercept: YARD_THROW_SECONDS },
        ),
        act(
          "chestPass",
          {
            prepare: 0.37, attack: 0.24, follow: 0.22, hold: 0.85, relax: 0.34, depth: 0.025, pitch: 6,
            prop: "handball",
            at: { x: 1.45, y: 1.3, z: 2 },
            flightDuration: YARD_PASS_SECONDS,
            marks: CHEST_PASS_MARKS,
          },
          { anchor: "by-pass" },
        ),
        act("gestureClap"),
        ...leap(0, 4.6, 180),
        act("jog", { to: to(-0.8, 5.4), face: 180 }),
        act("gesture", galleryGestureStroke({ kind: "fistPump", count: 3, pump: FIST_PUMP })),
        act("rest", { left: "hip", right: "hip", hold: 1.6 }),
      ]),
      person("ki", "m2", 2, 2, 270, [
        act("kickBall", {
          ball: "football",
          foot: "right",
          speed: YARD_KICK_SPEED,
          contactSpeed: 14,
          follow: 0.3,
          ...INSTEP_KICK,
        }),
        act("gestureBeckon"),
        act(
          "catchObject",
          { partner: { performer: "ca", action: "by-pass" }, give: 1.15, ball: "handball", intercept: YARD_PASS_SECONDS },
        ),
        // He lets the caught ball down to the ground beside his way, so his
        // hands are free to cheer. The aim is the ball's centre as it lands.
        act("chestPass", {
          prepare: 0.37, attack: 0.24, follow: 0.22, hold: 0.85, relax: 0.34, depth: 0.025, pitch: 6,
          prop: "handball",
          at: { x: 1.1, y: 0.1, z: 2.3 },
          flightDuration: 0.5,
          marks: CHEST_PASS_MARKS,
        }),
        act("walk", { to: to(2, 1.3), face: 270 }),
        act("kickLeft", {
          ball: "football2",
          speed: YARD_KICK_SPEED,
          contactSpeed: 14,
          follow: 0.3,
          ...INSTEP_KICK,
        }),
        act("gestureCheer"),
        act("jog", { to: to(0.8, 1.6), face: 270 }),
      ]),
    ],
    // The thrower picks the handball up from his feet; the footballs kicked
    // lie ahead of the kicker, the second where he steps to.
    [
      object("handball", "createSphericalBall", "handball", 0, 0.3),
      object("football", "createSphericalBall", "football", 1.7, 2),
      object("football2", "createSphericalBall", "football", 1.7, 1.3),
    ],
  ),
  scene(
    {
      id: "martial-forms",
      title: "Martial arts forms",
      summary:
        "Three students run punches, blocks and stances in different orders, then bow together.",
      setting: "sport",
      roles: { k1: "student", k2: "student", k3: "student" },
      needs: [],
    },
    "forms",
    [
      person("k2", "f1", 0, 0, 0, [
        act("frontStance", { ...MARTIAL_STEP, hands: "fist", hold: 0.5 }),
        standingWorkout("lowBlock", 2, LOW_BLOCK_EFFORT),
        standingWorkout("risingBlock", 2, RISING_BLOCK_EFFORT),
        act("martialArt", { ...HORSE_STANCE_STEP, kind: "horseStance", hands: "fist", hold: 1 }),
        act("karatePunches", {
          ...MARTIAL_STEP,
          count: 4,
          extend: 0.15,
          pause: 0.25,
          left: { posture: { trunk: { yaw: -10 } } },
          right: { posture: { trunk: { yaw: 10 } } },
        }),
        // The group bows after the last student finishes resetting to stand.
        act("stand", { hold: 0.5 }, { anchor: "mf-ready" }),
        act("gesture", galleryGestureStroke({ kind: "bow" })),
      ]),
      person("k1", "m1", -1.2, 0, 0, [
        act("martialArt", { ...HORSE_STANCE_STEP, kind: "horseStance", hands: "fist", hold: 1 }),
        act("karatePunches", {
          ...MARTIAL_STEP,
          count: 4,
          extend: 0.15,
          pause: 0.25,
          left: { posture: { trunk: { yaw: -10 } } },
          right: { posture: { trunk: { yaw: 10 } } },
        }),
        act("frontStance", { ...MARTIAL_STEP, hands: "fist", hold: 0.5 }),
        standingWorkout("lowBlock", 2, LOW_BLOCK_EFFORT),
        standingWorkout("risingBlock", 2, RISING_BLOCK_EFFORT),
        act("gesture", galleryGestureStroke({ kind: "bow" }), { sync: { of: "mf-ready", event: "end" } }),
      ]),
      person("k3", "m2", 1.2, 0, 0, [
        act(
          "martialArt",
          {
            ...MARTIAL_STEP,
            kind: "taiChiTransfer",
            hands: "flat",
            outward: { seconds: 1.5, posture: { trunk: { pitch: 8 } } },
            inward: { seconds: 1.5, posture: { trunk: { pitch: -4 } } },
          },
          { anchor: "mf-tai" },
        ),
        act(
          "martialArt",
          { ...HORSE_STANCE_STEP, kind: "horseStance", hands: "fist", hold: 1.5 },
          { sync: { of: "mf-tai", event: "relax" } },
        ),
        act("stand", { hold: 3 }),
        act("gesture", galleryGestureStroke({ kind: "bow" }), { sync: { of: "mf-ready", event: "end" } }),
      ]),
    ],
  ),
  scene(
    {
      id: "throwing-circle",
      title: "Throwing circle",
      summary:
        "A hammer thrower rehearses two turns, picks up the hammer and releases it after three turns.",
      setting: "sport",
      roles: { thr: "hammer thrower" },
      needs: [],
    },
    "throwing-circle",
    [
      person("thr", "m2", 0, -2.2, 0, [
        act("walk", { to: to(0, 0), face: 0 }),
        standingWorkout("armCircles", 2, ARM_CIRCLES_EFFORT),
        act("hammerTurn", hammerTurn(2, false)),
        act("walk", { to: to(0, 0), face: 0 }),
        act("stand", { hold: 0.4 }),
        act("pickUp", { prop: "hammer", hand: "right", handle: "handle", along: 0.65, lift: 0.08 }),
        act("hammerTurn", hammerTurn(3, true), { anchor: "hammer-release" }),
        act("look", {
          target: { type: "site", entity: "hammer", site: "head" },
          rise: 0.35,
          hold: 0.5,
          fall: 0.35,
        }),
        act("gesture", galleryGestureStroke({ kind: "fistPump", count: 3, pump: FIST_PUMP })),
      ]),
    ],
    [object("hammer", "createHammerThrow", "men", -0.35, 0.32)],
  ),
];
