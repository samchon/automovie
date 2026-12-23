import { GALLERY_GAITS } from "./GALLERY_ANIMALS";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanBearing,
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanGraspUse,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPose,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanMeeting,
  AutoMovieMotionHumanPace,
  AutoMovieMotionHumanReach,
  type AutoMovieMotionHumanExpression,
  type AutoMovieMotionHumanReaction,
  type AutoMovieMotionHumanWorkout,
} from "@automovie/motions";

import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import type { IScene } from "../structures/IScene";
import { READY_BOUNCE } from "./READY_BOUNCE";
import { ROLLING_RESISTANCE } from "./ROLLING_RESISTANCE";
import { SceneBuild } from "./SceneBuild";
import { SCENE_GESTURES } from "./SCENE_GESTURES";

const {
  act,
  at,
  counter,
  mutual,
  object,
  person,
  scene,
  seat,
  to,
}: typeof SceneBuild = SceneBuild;

/** One trooper's horse's place at the head of the squadron, metres. */
interface ITrooper {
  /** Lateral place. */
  x: number;

  /** Depth place, the front rank at 0. */
  z: number;
}

/**
 * Two ranks of three files, knee to knee: 1.8 m between files and 4 m between
 * ranks, an authored staging choice.
 */
const SQUADRON: readonly ITrooper[] = [0, 1].flatMap(
  (rank: number): ITrooper[] =>
    [-1, 0, 1].map(
      (file: number): ITrooper => ({ x: file * 1.8, z: -rank * 4 }),
    ),
);

/** Seconds the troopers draw and settle in the saddle before the squadron moves off. */
const CHARGE_START: number = 2;

/** The longest a trooper rides, seconds: the horse's stop ends the ride, so this bounds it and times nothing. */
const CHARGE_BOUND: number = 60;

/** The squadron's speeds at the walk, trot, canter and gallop, m/s. */
const CHARGE_SPEEDS = { walk: 1.6, trot: 3.4, canter: 5.5, gallop: 8 } as const;

/** How fast the squadron gains and loses speed, m/s². */
const CHARGE_ACCELERATION: number = 1.2;

/** Seconds from the change to the gallop until the horses reach its speed, when the trumpet calls. */
const CHARGE_SURGE: number = (CHARGE_SPEEDS.gallop - CHARGE_SPEEDS.canter) / CHARGE_ACCELERATION;

/**
 * Where a practice sword hangs on a mounted trooper: point down behind the left
 * thigh and clear of the horse's barrel, for a cross draw by the right hand.
 */
const CHARGE_SWORD: IAutoMovieRigidTransform = {
  position: { x: 0.34, y: 0.2, z: -0.12 },
  rotation: { x: 1, y: 0, z: 0, w: 0 },
};

/** The partner dance's tempo, beats a minute: the dance law's default `BPM`. */
const DANCE_BPM: number = 120;

/**
 * Beats each turn of the partner dance takes, one pivot step a beat: four, as
 * the dance captures turn (`danceCases`); no measured turn backs a default.
 */
const TURN_BEATS: number = 4;

const HURRY = { stride: 1.1, armSwing: 1.2 } as const;
const SEAT_TIMING = { descent: 0.5, forward: 0.5, settle: 0.5 } as const;

const WATCH_FRAME: IAutoMovieMotionFrameTarget = {
  type: "proportional",
  of: { type: "link", link: "chest" },
  axes: "heading",
  x: { shares: { shoulderHalfWidth: 0.4 } },
  y: { metres: 0.05 },
  z: { shares: { forearm: 0.85 } },
};

const PHONE_FRAME: IAutoMovieMotionFrameTarget = {
  type: "proportional",
  of: { type: "link", link: "chest" },
  axes: "heading",
  x: { shares: { shoulderHalfWidth: -0.5 } },
  y: { metres: -0.05 },
  z: { shares: { forearm: 0.9 } },
  facing: {
    y: { x: 0, y: 0, z: -1 },
    z: { x: 0, y: 1, z: 0 },
  },
};

const FLINCH_POSE: AutoMovieMotionHumanReaction.IStartle = {
  rise: 0.2,
  recover: 0.4,
  lean: 15,
  shift: 0.08,
  duck: 12,
  left: {
    effector: { type: "hand", side: "left", surface: "fist" },
    target: { type: "site", site: "cheekLeft" },
  },
  right: {
    effector: { type: "hand", side: "right", surface: "fist" },
    target: { type: "site", site: "cheekRight" },
  },
};

const NECK_ORBIT: AutoMovieMotionHumanExpression.IOrbit = {
  enter: { duration: 0.3, angles: { neck: [15, 0, 0] } },
  peak: { duration: 0.3, angles: { neck: [0, 15, 0] } },
  leave: { duration: 0.4, peak: 0.2, angles: { neck: [-10, 0, 0] } },
};

const SHOULDER_ORBIT: AutoMovieMotionHumanExpression.IOrbit = {
  enter: { duration: 0.3, angles: { leftShoulder: [0, 12, 0], rightShoulder: [0, 12, 0] } },
  peak: { duration: 0.3, angles: { leftShoulder: [12, 0, 0], rightShoulder: [12, 0, 0] } },
  leave: { duration: 0.4, peak: 0.2, angles: { leftShoulder: [0, -6, 0], rightShoulder: [0, -6, 0] } },
};

const ONE_KNEE = {
  kind: "one",
  knee: "right",
  step: 0.5,
  lower: 0.5,
  settle: 0.5,
  hold: 1,
  posture: { left: { hip: 90, knee: 90 }, right: { knee: 90 } },
} as const;

const CLOSED_HOLD_EFFORT: IAutoMovieMotionHumanPose.IBodyShape = {
  joints: {
    leftUpperArm: { flexion: 60, abduction: 70 },
    leftLowerArm: { flexion: 80 },
    rightUpperArm: { flexion: 70, abduction: 30 },
    rightLowerArm: { flexion: 85 },
  },
};

const OVER_SHOULDER_KEY: IAutoMovieMotionHumanBearing.ICoupleKey = {
  rests: "abdomen",
  on: "yoke",
  turn: 90,
  pitch: 85,
  legs: [20, 20, 0],
  // The right arm hangs before the bearer's chest.
  arms: [null, [90, 0, 0]],
  clings: [null, null],
  holds: [
    null,
    {
      grips: { type: "borne", region: "wristRight" },
      place: {
        region: "shoulderRight",
        offset: { out: 0.1, up: -0.3, forward: 0.3 },
      },
    },
  ],
};

const GREET_SHAKE: IAutoMovieMotionHumanMeeting.IShared =
  AutoMovieMotionHumanMeeting.share({
    kind: "handshake",
    width: 0.08,
    dwell: 1.2,
    at: {
      type: "world",
      transform: {
        position: { x: 0, y: 1.15, z: 0 },
        rotation: { x: Math.SQRT1_2, y: -Math.SQRT1_2, z: 0, w: 0 },
      },
    },
    roles: [
      { name: "initiator", subject: "b", side: "right" },
      { name: "responder", subject: "a", side: "right" },
    ],
  });

const WRESTLE_SHAKE: IAutoMovieMotionHumanMeeting.IShared =
  AutoMovieMotionHumanMeeting.share({
    kind: "handshake",
    width: 0.08,
    dwell: 1.0,
    at: {
      type: "world",
      transform: {
        position: { x: -0.23, y: 1.15, z: 0.305 },
        rotation: { x: 0, y: 0, z: -Math.SQRT1_2, w: Math.SQRT1_2 },
      },
    },
    roles: [
      { name: "initiator", subject: "red", side: "right" },
      { name: "responder", subject: "blue", side: "right" },
    ],
  });

/** The leader's raised left hand, low enough above the crown for the follower to reach. */
const ARCH: IAutoMovieMotionFrameTarget = {
  type: "proportional",
  of: { type: "site", site: "crown" },
  axes: "heading",
  x: { shares: { shoulderHalfWidth: 1 } },
  y: { metres: 0.18 },
  z: { metres: 0.12 },
};

/**
 * Follower's right palm connects live to the leader's raised left palm during
 * the entry half of the underarm turn, staying connected across the seam.
 */
const UNDERARM_HAND_CONNECT_IN: IAutoMovieMotionHumanGesture.IStroke = {
  clock: {
    phases: [
      { name: "prepare", length: 0.3, fixed: true, event: false },
      { name: "strokeStart", length: 0, fixed: true },
      { name: "strokeEnd", length: 0.7, still: true, fixed: true },
      { name: "retract", length: 0, fixed: true },
    ],
  },
  operations: [
    AutoMovieMotionHumanReach.arm<IAutoMovieMotionHumanGesture.Instant>({
      side: "right",
      stages: [
        {
          type: "goal",
          start: "strokeStart",
          end: "end",
          touch: true,
          goal: {
            effector: { type: "hand", side: "right", surface: "palm" },
            target: { type: "site", entity: "lea", site: "palmLeft" },
            align: "contact",
            track: "live",
          },
        },
      ],
    }),
  ],
};

/**
 * Follower keeps her right palm connected to the leader's raised left palm
 * through the exit half of the underarm turn, then retracts.
 */
const UNDERARM_HAND_CONNECT_OUT: IAutoMovieMotionHumanGesture.IStroke = {
  clock: {
    phases: [
      { name: "prepare", length: 0, fixed: true, event: false },
      { name: "strokeStart", length: 0, fixed: true },
      { name: "strokeEnd", length: 0.7, still: true, fixed: true },
      { name: "retract", length: 0.3, fixed: true },
    ],
  },
  operations: [
    AutoMovieMotionHumanReach.arm<IAutoMovieMotionHumanGesture.Instant>({
      side: "right",
      back: "end",
      stages: [
        {
          type: "goal",
          start: "start",
          end: "retract",
          touch: true,
          goal: {
            effector: { type: "hand", side: "right", surface: "palm" },
            target: { type: "site", entity: "lea", site: "palmLeft" },
            align: "contact",
            track: "live",
          },
        },
      ],
    }),
  ],
};

/** Regular planted bounce beats for a boxer's or wrestler's ready stance. */
function bounceBeats(
  count: number,
): readonly [AutoMovieMotionHumanWorkout.IBeat, ...AutoMovieMotionHumanWorkout.IBeat[]] {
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

/**
 * A work frame on a bench top, just behind its front edge.
 *
 * @param x Along the bench, metres.
 * @param z Depth on the bench, metres.
 * @returns The target frame.
 */
function work(x: number, z: number = 0.4): IAutoMovieMotionFrameTargetWorld {
  return {
    type: "world",
    transform: {
      position: { x, y: SceneBuild.COUNTER_TOP, z },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
}

/**
 * A one-hand tool lying level on the workshop's bench with its working end
 * toward the far side, where a pick-up takes it by its grip. Each tool stands
 * along +Y from the butt of its handle, so it is turned a quarter turn about
 * +X, its butt at the bench top.
 *
 * @param subject The tool's id.
 * @param producer The named tool producer.
 * @param x The butt's floor point, metres.
 * @param z The butt's floor point, metres.
 * @returns The tool.
 */
function tool(
  subject: string,
  producer: string,
  x: number,
  z: number,
  params?: Record<string, IPlaygroundComposition.IObjectParameter>,
): ReturnType<typeof object> {
  return {
    ...object(subject, producer, undefined, x, z, 0, SceneBuild.COUNTER_TOP, params),
    rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
  };
}

/**
 * Taking up a tool lying on the bench by its grip for its work.
 *
 * @param subject The tool's id.
 * @param line Whether the tool's working line lies square to or along the forearm.
 * @param facing Optional carry facing frame override.
 * @returns The pick-up.
 */
function taken(
  subject: string,
  line: IAutoMovieMotionHumanGraspUse.IUse["line"],
  facing?: { y: IAutoMovieVector3; z: IAutoMovieVector3 },
): ReturnType<typeof act> {
  const baseCarry = SceneBuild.carryTarget("right");
  const carry = facing === undefined ? baseCarry : { ...baseCarry, facing };
  return act("pickUp", {
    prop: subject,
    handle: "grip",
    hand: "right",
    lift: 0.08,
    reach: 0.45,
    gripClosed: 0.12,
    liftOff: 0.2,
    lifted: 0.35,
    carry,
    use: { tip: "face", line },
  });
}

/**
 * Where the first carpenter's hammer lies on the bench and is put back, floor
 * metres.
 */
const HAMMER_A: Pick<IAutoMovieVector3, "x" | "z"> = { x: -1.13, z: 0.42 };

/**
 * Where the first carpenter's saw lies on the bench and is put back, floor
 * metres.
 */
const SAW_A: Pick<IAutoMovieVector3, "x" | "z"> = { x: -1.03, z: 0.42 };

/**
 * Where the second carpenter's hammer lies on the bench and is put back, floor
 * metres.
 */
const HAMMER_B: Pick<IAutoMovieVector3, "x" | "z"> = { x: -0.23, z: 0.42 };

/** The step's authored dimensions shared with the performer's footing. */
interface IEntryStep extends IPlaygroundComposition.IObjectParameters {
  /** Riser height, in metres. */
  height: number;
  /** Tread depth, in metres. */
  depth: number;
}

/** The residential rise and tread of `createKerb`'s step, in metres. */
const GOODNIGHT_STEP: IEntryStep = {
  height: 0.196,
  depth: 0.254,
  length: 1,
  mass: 60,
};

/** The partner, riding and work scenes of #3392. */
export const SCENES_PARTNER: readonly IScene[] = [
  scene(
    {
      id: "shoulder-greeting",
      title: "Shoulder greeting",
      summary:
        "Two friends wave, shake hands, chat and clasp each other's shoulder.",
      setting: "partner",
      roles: { a: "guest", b: "guest" },
      needs: [],
    },
    "shoulder-greeting",
    [
      person("a", "m1", 0, -4, 0, [
        act(
          "look",
          {
            target: {
              type: "world",
              transform: {
                position: { x: 0, y: 1.7, z: 0.45 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              },
            },
            rise: 0.25,
            hold: 0.3,
            fall: 0.25,
          },
          { anchor: "greet-seen" },
        ),
        act("wave", SCENE_GESTURES.wave, { anchor: "greet-wave" }),
        act("walk", { to: to(0, -0.45), face: 0 }),
        // Arrived, a waits for b to start the handshake after beckoning.
        act(
          "handshake",
          {
            subject: "a",
            partner: "b",
            partnerAction: "greet-shake",
            hand: "right",
            hold: 1.2,
            approach: 0.4,
            release: 0.4,
            outcome: "shake",
            role: "responder",
            meeting: GREET_SHAKE,
            count: 2,
            cycleSeconds: 0.45,
            amplitude: 0.04,
          },
          { anchor: "greet-shake-a", sync: { of: "greet-shake", event: "start" } },
        ),
        act("palmsUp", SCENE_GESTURES.palmsUp),
        act("nod", SCENE_GESTURES.nod),
        // Leave the handshake at arm's length, then close for the clasp.
        act("walk", { to: to(0, -0.3), face: 0 }),
      ]),
      // Their reciprocal right-to-left grips stay on opposite sides of one
      // shared centreline when the two bodies face each other.
      person("b", "m1", 0, 0.45, 180, [
        act("look", {
          target: { type: "site", entity: "a", site: "face" },
          rise: 0.2,
          hold: 0.2,
          fall: 0.2,
        }),
        act("wave", { ...SCENE_GESTURES.wave, sides: ["left"] }, { sync: { of: "greet-wave", event: "stroke", offset: 0.1 } }),
        act("beckon", SCENE_GESTURES.beckon),
        act(
          "handshake",
          {
            subject: "b",
            partner: "a",
            partnerAction: "greet-shake-a",
            hand: "right",
            hold: 1.2,
            approach: 0.4,
            release: 0.4,
            outcome: "shake",
            role: "initiator",
            meeting: GREET_SHAKE,
            count: 2,
            cycleSeconds: 0.45,
            amplitude: 0.04,
          },
          { anchor: "greet-shake" },
        ),
        act("shrug", SCENE_GESTURES.shrug),
        act("nod", SCENE_GESTURES.nod),
      ]),
    ],
    [],
    [
      mutual({
        name: "shoulderClasp",
        cast: { one: "a", other: "b" },
        params: { side: "right", approach: 0.45, hold: 1, withdraw: 0.4 },
      }),
    ],
  ),
  scene(
    {
      id: "partner-dance",
      title: "Partner dance",
      summary:
        "A couple spins, she turns under his arm, they walk a promenade and she closes in.",
      setting: "partner",
      roles: { lea: "lead", fol: "follower" },
      needs: [],
      featured: 9,
    },
    "dance",
    [
      person("lea", "m1", 0, 0, 0, [
        act("workout", {
          kind: "closedHold",
          count: 1,
          tempo: {
            eccentricDuration: 0.4,
            bottomPauseDuration: 0.4,
            concentricDuration: 0.4,
          },
          pause: 0,
          effort: CLOSED_HOLD_EFFORT,
          rest: "entered",
        }),
        act("walk", { to: to(0, 0), face: 180 }),
        act("walk", { to: to(0, 0), face: 0 }),
        // The arch stays up while she turns under it, one beat a pivot step.
        act(
          "gesture",
          {
            kind: "raiseHand", side: "left", at: ARCH,
            approach: 0.35, hold: (TURN_BEATS * 60) / DANCE_BPM, retract: 0.35,
          },
          { anchor: "dance-arch" },
        ),
        act("stand", { hold: 2.3 }),
        act(
          "walk",
          { to: to(0, 2.2), pace: AutoMovieMotionHumanPace.SLOW },
          { anchor: "dance-walk" },
        ),
        act("handOnHeart", { side: "right", approach: 0.4, hold: 0.8, withdraw: 0.4 }),
        act("nod", SCENE_GESTURES.nod, { anchor: "dance-nod" }),
      ]),
      person("fol", "f1", 0, 0.45, 180, [
        act("workout", {
          kind: "closedHold",
          count: 1,
          tempo: {
            eccentricDuration: 0.4,
            bottomPauseDuration: 0.4,
            concentricDuration: 0.4,
          },
          pause: 0,
          effort: CLOSED_HOLD_EFFORT,
          rest: "entered",
        }),
        act("walk", { to: to(0, 0.45), face: 0 }),
        act("walk", { to: to(0, 0.45), face: 180 }),
        // She turns under his raised left hand, her own right raised to it.
        act(
          "walk",
          { to: to(0, 0.45), face: 0 },
          {
            sync: { of: "dance-arch", event: "strokeStart" },
            over: [act("gesture", UNDERARM_HAND_CONNECT_IN)],
          },
        ),
        act(
          "walk",
          { to: to(0, 0.45), face: 180 },
          {
            over: [act("gesture", UNDERARM_HAND_CONNECT_OUT)],
          },
        ),
        act("sideShuffle", {
          travel: { x: -0.35, y: 0, z: 0 },
          leadSeconds: 0.4,
          followSeconds: 0.4,
        }),
        act(
          "walk",
          { to: to(-0.5, 2), face: 0, pace: AutoMovieMotionHumanPace.SLOW },
          { sync: { of: "dance-walk", event: "start" } },
        ),
        act(
          "approach",
          {
            target: at("lea", "upperArmRight"),
            from: "right",
            at: 0.38,
          },
          { sync: { of: "dance-walk", event: "end" } },
        ),
        act(
          "touch",
          {
            approach: 0.4,
            hold: 1.5,
            withdraw: 0.4,
            hands: [
              {
                side: "left",
                surface: "palm",
                target: {
                  type: "surfacePatch",
                  of: { type: "site", entity: "lea", site: "shoulderRight" },
                  placement: { type: "offset", up: 0.025, out: -0.02 },
                },
              },
            ],
          },
          { sync: { of: "dance-nod", event: "end" } },
        ),
      ]),
    ],
  ),
  scene(
    {
      id: "goodnight",
      title: "Goodnight",
      summary:
        "A parent steps up to the door, kisses his grown child's forehead and they wave goodnight.",
      setting: "partner",
      roles: { par: "parent", kid: "grown child" },
      needs: [],
    },
    "goodnight",
    [
      person("par", "m1", 0, -3.4, 0, [
        act("walk", { to: to(0, 0) }),
        act("climbStairs", {
          count: 1,
          riser: GOODNIGHT_STEP.height,
          tread: GOODNIGHT_STEP.depth,
          start: 0.05,
          on: "entryStep",
        }),
        act("foreheadKiss", {
          partner: "kid",
          approach: 0.45,
          hold: 0.4,
          withdraw: 0.45,
        }),
        act(
          "look",
          {
            recruit: "trunk",
            cue: "seen",
            target: {
              type: "world",
              transform: {
                position: { x: 0.8, y: 1.75, z: 0.54 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              },
            },
            rise: 0.35,
            hold: 0.6,
            fall: 0.35,
          },
        ),
        act(
          "checkWatch",
          {
            approach: 0.45,
            hold: 0.8,
            recover: 0.45,
            target: WATCH_FRAME,
          },
          { anchor: "goodnight-watch" },
        ),
        act("look", {
          target: {
            type: "world",
            transform: {
              position: { x: 0, y: 1.6, z: 0.9 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          },
          rise: 0.3,
          hold: 0.4,
          fall: 0.3,
        }),
        act("wave", SCENE_GESTURES.wave, { anchor: "goodnight-wave" }),
      ]),
      person("kid", "f2", 0, 0.9, 180, [
        act("look", {
          target: { type: "site", entity: "par", site: "face" },
          cue: "seen",
          rise: 0.3,
          hold: 0.4,
          fall: 0.3,
        }),
        act("wave", SCENE_GESTURES.wave),
        act("stand", { hold: 2.5, sway: 0 }),
        act(
          "flickOff",
          {
            approach: 0.35,
            hold: 0.4,
            withdraw: 0.35,
            side: "right",
            target: { type: "site", entity: "par", site: "shoulderLeft" },
            to: {
              type: "proportional",
              of: { type: "site", entity: "par", site: "shoulderLeft" },
              axes: "of",
              x: { metres: 0.08 },
              y: { metres: 0.04 },
            },
          },
          {
            sync: { of: "goodnight-watch", event: "end" },
          },
        ),
        act("wave", { ...SCENE_GESTURES.wave, sides: ["left"] }, {
            sync: {
              of: "goodnight-wave",
              event: "stroke",
              offset: 0.3,
            },
          }),
      ]),
    ],
    [object("entryStep", "createKerb", "step", 0, 0.31, 0, 0, GOODNIGHT_STEP)],
  ),
  scene(
    {
      id: "carried-off",
      title: "Carried off",
      summary:
        "A guest wilts in the heat, and a firefighter hurries over and carries her off.",
      setting: "partner",
      roles: { fir: "firefighter", gst: "guest" },
      needs: [],
    },
    "carried-off",
    [
      person("fir", "m2", 0, -4.5, 0, [
        act(
          "look",
          {
            target: {
              type: "world",
              transform: {
                position: { x: 0, y: 1.3, z: 0.35 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              },
            },
            recruit: "trunk",
            cue: "seen",
            rise: 0.35,
            hold: 0.6,
            fall: 0.35,
          },
          { anchor: "faint-seen" },
        ),
        // Stop beside her left side, so the comforting arm clears her body; the
        // carry then lifts her from where she stands.
        act("hurry", { to: to(-0.22, -0.2), face: 0, ...HURRY }),
        // A hand on the outside of her upper arm, the forearm down her side.
        act("comfort", {
          approach: 0.4,
          hold: 1,
          withdraw: 0.4,
          side: "right",
          target: { type: "site", entity: "gst", site: "upperArmLeft" },
        }),
        act("stand", { hold: 1 }),
        act(
          "walk",
          { to: to(0, -5.5) },
          {
            anchor: "carry",
            over: [
              act("bearing", {
                partners: { bearer: "fir", borne: "gst" },
                key: OVER_SHOULDER_KEY,
                lift: 1,
                hold: 6.5,
                setDown: 1,
              }),
            ],
          },
        ),
      ]),
      person("gst", "f1", 0, 0.35, 180, [
        act("wave", { ...SCENE_GESTURES.wave, repeat: { ...SCENE_GESTURES.wave.repeat, count: 4 } }),
        act(
          "gesture",
          { ...SCENE_GESTURES.touchFace, region: "forehead" },
        ),
        act("flinch", { ...FLINCH_POSE, intensity: 0.4 }),
        act(
          "borne",
          {
            partners: { bearer: "fir", borne: "gst" },
            key: OVER_SHOULDER_KEY,
            lift: 1,
            hold: 6.5,
            setDown: 1,
          },
          { sync: { of: "carry" } },
        ),
      ]),
    ],
  ),
  scene(
    {
      id: "judo-randori",
      title: "Judo screen rehearsal",
      summary:
        "Two performers bow, square off and rehearse a turn and a separate floor reaction.",
      setting: "partner",
      roles: { tor: "tori", uke: "uke" },
      needs: [],

    },
    "judo",
    [
      person("tor", "m2", 0, -0.27, 8, [
        act("bow", { ...SCENE_GESTURES.bow, degrees: 30 }),
        act("selfAction", {
          kind: "shoulderRoll",
          approach: 0.4,
          settle: 0.15,
          recover: 0.4,
          orbits: [SHOULDER_ORBIT],
        }),
        act("selfAction", {
          kind: "neckRoll",
          approach: 0.4,
          settle: 0.15,
          recover: 0.4,
          orbits: [NECK_ORBIT],
        }),
        act("squareShoulders", SCENE_GESTURES.squareShoulders),
        act("stand", { hold: 1.5, sway: 0 }),
      ]),
      person("uke", "m1", 0.09, 0.27, 188, [
        act("bow", { ...SCENE_GESTURES.bow, degrees: 30 }),
        act("selfAction", {
          kind: "neckRoll",
          approach: 0.4,
          settle: 0.15,
          recover: 0.4,
          orbits: [NECK_ORBIT],
        }),
        act("selfAction", {
          kind: "shoulderRoll",
          approach: 0.4,
          settle: 0.15,
          recover: 0.4,
          orbits: [SHOULDER_ORBIT],
        }),
        act("squareShoulders", SCENE_GESTURES.squareShoulders),
        act("stand", { hold: 1.5, sway: 0 }),
      ]),
    ],
    // The tiles' tops are flush with the exchange's ground support plane.
    [-0.6096, 0, 0.6096].flatMap((x: number, column: number) =>
      [-0.65, 1.22].map((z: number, row: number) => ({
        ...object(
          `mat-${column}-${row}`,
          "createExerciseMat",
          "gym",
          x,
          z,
          0,
          -0.0127,
          {
            size: "74in",
          },
        ),
        fixed: true,
      })),
    ),
    [
      mutual({
        name: "grappling",
        cast: { initiator: "tor", receiver: "uke" },
        params: {
          approach: 0.45,
          hold: 0.8,
          withdraw: 0.45,
          blocking: {
            initiator: {
              blocking: { type: "turn", degrees: -180 },
              contact: {
                side: "right",
                target: { type: "site", entity: "uke", site: "upperArmLeft" },
              },
            },
            responder: {
              blocking: { type: "dip", depth: 0.15, pitch: 25 },
            },
          },
        },
      }),
    ],
  ),
  scene(
    {
      id: "wrestling-reset",
      title: "Wrestling reset",
      summary:
        "Two wrestlers shake hands and rehearse a low cue and a standing reaction.",
      setting: "partner",
      roles: { red: "initiator", blue: "defender" },
      needs: [],

      // The alternate cast cannot reach the staged grip at these marks.
      bodySwap: false,
    },
    "exercise-grapple-singleLeg",
    [
      person("red", "m1", 0, -2, 0, [
        // Let Blue complete the neck roll before Red offers a hand.
        act("dance", {
          kind: "bounce",
          bpm: 120,
          lead: 0.5,
          excursion: READY_BOUNCE,
          beats: bounceBeats(9),
        }),
        act("walk", { to: to(0, -0.21), face: 0 }),
        act(
          "handshake",
          {
            subject: "red",
            partner: "blue",
            partnerAction: "wr-shake-blue",
            hand: "right",
            hold: 1,
            approach: 0.4,
            release: 0.4,
            outcome: "shake",
            role: "initiator",
            meeting: WRESTLE_SHAKE,
            count: 2,
            cycleSeconds: 0.45,
            amplitude: 0.04,
          },
          { anchor: "wr-shake" },
        ),
        act("crouch", {
          depth: { type: "knee", degrees: 75 },
          pitch: 20,
          descend: 0.5,
          hold: 0.6,
          ascend: 0.5,
        }),
        act("stand", { hold: 0.3, sway: 0 }),
      ]),
      person("blue", "m2", -0.46, 0.82, 165, [
        act("selfAction", {
          kind: "shoulderRoll",
          approach: 0.4,
          settle: 0.15,
          recover: 0.4,
          orbits: [SHOULDER_ORBIT],
        }),
        act("selfAction", {
          kind: "neckRoll",
          approach: 0.4,
          settle: 0.15,
          recover: 0.4,
          orbits: [NECK_ORBIT],
        }),
        act(
          "handshake",
          {
            subject: "blue",
            partner: "red",
            partnerAction: "wr-shake",
            hand: "right",
            hold: 1,
            approach: 0.4,
            release: 0.4,
            outcome: "shake",
            role: "responder",
            meeting: WRESTLE_SHAKE,
            count: 2,
            cycleSeconds: 0.45,
            amplitude: 0.04,
          },
          { anchor: "wr-shake-blue", sync: { of: "wr-shake" } },
        ),
        act("crouch", {
          depth: { type: "knee", degrees: 75 },
          pitch: 20,
          descend: 0.5,
          hold: 0.6,
          ascend: 0.5,
        }),
        act("stand", { hold: 0.3, sway: 0 }),
      ]),
    ],
    [],
    [
      mutual({
        name: "grappling",
        cast: { initiator: "red", receiver: "blue" },
        params: {
          approach: 0.4,
          hold: 0.6,
          withdraw: 0.4,
          blocking: {
            initiator: { blocking: { type: "dip", depth: 0.25, pitch: 30 } },
            responder: { blocking: { type: "denied" } },
          },
        },
      }),
    ],
  ),
  scene(
    {
      id: "rescue",
      title: "Rescue",
      summary:
        "A hurt woman waves for help; a rescuer hurries over, kneels and carries her off.",
      setting: "partner",
      roles: { res: "rescuer", hur: "the hurt" },
      needs: [],
    },
    "rescue",
    [
      person("res", "m2", 0, -3.5, 0, [
        act(
          "look",
          {
            target: {
              type: "world",
              transform: {
                position: { x: 0, y: 1.2, z: 1.6 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              },
            },
            recruit: "trunk",
            cue: "seen",
            rise: 0.35,
            hold: 0.6,
            fall: 0.35,
          },
          { anchor: "rescue-seen" },
        ),
        act("hurry", { to: to(0, 1), ...HURRY }),
        act("kneelBriefly", ONE_KNEE),
        act(
          "walk",
          { to: to(0, -4.3) },
          {
            anchor: "carry",
            over: [
              act("bearing", {
                partners: { bearer: "res", borne: "hur" },
                key: OVER_SHOULDER_KEY,
                lift: 1,
                hold: 5.8,
                setDown: 1,
              }),
            ],
          },
        ),
      ]),
      person("hur", "f1", 0, 1.6, 180, [
        act("flinch", { ...FLINCH_POSE, intensity: 0.4 }),
        act("touch", {
          approach: 0.35,
          hold: 1,
          withdraw: 0.35,
          hands: [
            {
              side: "right",
              surface: "palm",
              target: { type: "site", site: "hipRight" },
            },
          ],
        }),
        // Three waves leave the hurt time to let go of her hip before the
        // fastest rescuer the takes cast reaches her: `borne` starts on the
        // rescuer's clock, and a hold cannot be cut into it.
        act("wave", { ...SCENE_GESTURES.wave, repeat: { ...SCENE_GESTURES.wave.repeat, count: 3 } }),
        act("flinch", { ...FLINCH_POSE, intensity: 0.4 }),
        act("touch", {
          approach: 0.35,
          hold: 0.3,
          withdraw: 0.35,
          hands: [
            {
              side: "right",
              surface: "palm",
              target: { type: "site", site: "hipRight" },
            },
          ],
        }),
        act(
          "borne",
          {
            partners: { bearer: "res", borne: "hur" },
            key: OVER_SHOULDER_KEY,
            lift: 1,
            hold: 5.8,
            setDown: 1,
          },
          { sync: { of: "carry" } },
        ),
      ]),
    ],
  ),
  scene(
    {
      id: "ride-out",
      title: "Ride out",
      summary:
        "A rider mounts a standing horse, looks out, waves, points ahead and cheers.",
      setting: "ride",
      roles: { rid: "rider" },
      needs: [],
      view: "side",
    },
    "ride",
    [
      person("rid", "f1", 0, -0.6, 90, [
        // Mount astride from the near side, then ride seated.
        act("sitCarried", { seat: seat("horse"), ...SEAT_TIMING, hold: 0.5 }),
        act(
          "rideSeated",
          { on: "horse", duration: 10, posture: "astride", share: 0 },
          {
            over: [
              act("look", {
                target: {
                  type: "world",
                  transform: {
                    position: { x: 3, y: 2, z: 3 },
                    rotation: { x: 0, y: 0, z: 0, w: 1 },
                  },
                },
                recruit: "head",
                rise: 0.35,
                hold: 0.8,
                fall: 0.35,
              }),
              act("wave", { ...SCENE_GESTURES.wave, repeat: { ...SCENE_GESTURES.wave.repeat, count: 3 } }),
              act(
                "gesture",
                { ...SCENE_GESTURES.point, target: AutoMovieMotionHumanFrame.of({ target: {
                    kind: "point",
                    frame: "world",
                    at: { x: 6, y: 1.5, z: -1 },
                  } }), hold: 0.8 },
              ),
              // A cheer bounces on planted feet, so a rider throws both arms up instead.
              act("wave", { ...SCENE_GESTURES.wave, form: "overhead", sides: ["left", "right"] }),
            ],
          },
        ),
      ]),
    ],
    // Wintec's largest, 18 in seat: a seed-drawn smaller seat left the rider's
    // pelvis no clear bearing region on it. The treads hang at the stirrup
    // band's middle, 0.675 m (1.35 m leathers), for this rider of middling
    // height (1.70 m), rather than a seed-drawn length that may not fit her leg.
    [
      SceneBuild.horse("horse", 0, 0, 90, {
        seatSize: 0.4572,
        stirrupDrop: 0.675,
      }),
    ],
  ),
  scene(
    {
      id: "cavalry-charge",
      title: "Cavalry squadron, walk to charge",
      summary:
        "Two ranks advance from walk to gallop, lifting padded rehearsal props together at the trumpet cue.",
      setting: "ride",
      roles: Object.fromEntries(
        SQUADRON.map((_: ITrooper, k: number) => [
          `r${k}`,
          `trooper ${k + 1}`,
        ]),
      ),
      needs: [],
      view: "side",
    },
    "ride",
    SQUADRON.map((trooper: ITrooper, k: number) =>
      person(
        `r${k}`,
        k % 2 === 0 ? "m1" : "f1",
        // In the saddle from the start.
        trooper.x,
        trooper.z,
        0,
        [
          act(
            "rideSeated",
            {
              on: `h${k}`,
              seat: "seat",
              feet: { left: "leftStirrup", right: "rightStirrup" },
              duration: CHARGE_BOUND,
              posture: "astride",
              share: 0,
              hands: { left: "leftRein" },
              approach: 0.4,
            },
            { until: { type: "anchor-event", of: `h${k}:trajectory`, event: "stop" }, over: [act("quiverDraw", {
              arrow: `s${k}`,
              site: "grip",
              hand: "right",
              lift: 0.15,
              reach: 0.5,
              gripClosed: 0.12,
              liftOff: 0.9,
              // Drawn to an upright carry before the right shoulder.
              carry: {
                ...SceneBuild.carryTarget("right"),
                facing: { y: { x: 0, y: 1, z: 0 }, z: { x: 0, y: 0, z: 1 } },
              },
            }), act("propCue", {
              performer: `r${k}`,
              prop: `s${k}`,
              hand: "right",
              pose: {
                position: { x: -0.28, y: 1.08, z: 0.25 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              },
              approach: 0.6,
              hold: 0.5,
              recover: 0.6,
            }, {
              anchor: `display-${k}`,
              sync: { of: "h0:gaits", event: "gait:canter-gallop", offset: CHARGE_SURGE, align: "accent" },
            })] },
          ),
        ],
      ),
    ),
    [
      ...SQUADRON.map((_: ITrooper, k: number) => ({
        ...object(
          `s${k}`,
          "createStagePracticeSwordProp",
          undefined,
          0,
          0,
          0,
          0,
          { length: 1.15, mass: 0.55 },
        ),
        worn: { subject: `r${k}`, bone: "hips" as const, offset: CHARGE_SWORD },
      })),
      // The ride-out's saddle and leathers, chosen for a rider 1.70 m tall.
      ...SQUADRON.map((trooper: ITrooper, k: number) => ({
        ...SceneBuild.horse(`h${k}`, trooper.x, trooper.z, 0, {
          seatSize: 0.4572,
          stirrupDrop: 0.675,
        }),
        gait: GALLERY_GAITS.equine,
        trajectory: {
          at: CHARGE_START,
          legs: [
            { kind: "straight" as const, length: 12, gait: "walk" },
            { kind: "straight" as const, length: 16, gait: "trot" },
            { kind: "straight" as const, length: 30, gait: "canter" },
            { kind: "straight" as const, length: 40, gait: "gallop" },
          ],
          cruise: CHARGE_SPEEDS.gallop,
          speeds: [CHARGE_SPEEDS.walk, CHARGE_SPEEDS.trot, CHARGE_SPEEDS.canter, CHARGE_SPEEDS.gallop],
          acceleration: CHARGE_ACCELERATION,
          deceleration: CHARGE_ACCELERATION,
          startFromStanding: true as const,
        },
      })),
    ],
  ),
  scene(
    {
      id: "into-a-car",
      title: "Into a car",
      summary:
        "A driver and a passenger open the front doors, duck in to sit and nod.",
      setting: "ride",
      roles: { drv: "driver", pas: "passenger" },
      needs: [],
    },
    "into-a-car",
    [
      person("drv", "m1", 1.6, -3.4, 0, [
        act("checkWatch", {
          approach: 0.45,
          hold: 0.8,
          recover: 0.45,
          target: WATCH_FRAME,
        }),
        act("walk", { to: to(1.15, -0.2), face: 270 }),
        act("openDoor", {
          door: "car",
          handle: "driverDoorHandle",
          hand: "right",
          duration: 0.9,
          reach: 0.4,
        }),
        act("walk", { to: to(0.75, -0.2), face: 90 }),
        act("getIn", {
          seat: seat("car", "driverSeat"),
          approach: { type: "site", entity: "car", site: "driverSeat" },
          through: { type: "aperture", entity: "car", id: "driverAperture" },
          gap: 0.02,
          settling: 0.25,
          transfer: 1.8,
          swing: 1,
          hold: 0.5,
        }),
        act("nod", SCENE_GESTURES.nod),
      ]),
      person("pas", "f1", -1.6, -3.4, 0, [
        act("checkPhone", {
          approach: 0.45,
          hold: 2,
          recover: 0.45,
          hand: "right",
          head: 18,
          target: PHONE_FRAME,
        }),
        act("walk", { to: to(-1.15, -0.2), face: 90 }),
        act("openDoor", {
          door: "car",
          handle: "passengerDoorHandle",
          hand: "left",
          duration: 0.9,
          reach: 0.4,
        }),
        act("walk", { to: to(-0.75, -0.2), face: 270 }),
        act("getIn", {
          seat: seat("car", "passengerSeat"),
          approach: { type: "site", entity: "car", site: "passengerSeat" },
          through: { type: "aperture", entity: "car", id: "passengerAperture" },
          gap: 0.02,
          settling: 0.25,
          transfer: 1.8,
          swing: 1,
          hold: 0.5,
        }),
        act("nod", SCENE_GESTURES.nod),
      ]),
    ],
    [SceneBuild.car("car", "sedan", 0, 0)],
  ),
  scene(
    {
      id: "workshop",
      title: "Workshop",
      summary:
        "Two carpenters hammer and saw at a bench while two porters carry and haul loads.",
      setting: "work",
      roles: { w1: "carpenter", w2: "carpenter", w3: "porter", w4: "porter" },
      needs: [],
    },
    "workshop",
    [
      // A step back from the bench's front edge: at 0.12 m the hips stood at
      // it, and a hand opening on a tool it lays back there swept a finger
      // into them.
      person("w1", "m2", -0.95, 0, 0, [
        taken("hammerA", "square"),
        act("useTool", {
          side: "right",
          prop: "hammerA",
          on: work(-1.05),
          count: 4,
          cycleSeconds: 0.65,
          approach: 0.45,
          recover: 0.45,
          stroke: { type: "pivot", angle: 45 },
        }),
        act("putDown", {
          prop: "hammerA",
          hand: "right",
          to: { ...HAMMER_A, y: SceneBuild.COUNTER_TOP },
          carry: 0.45,
          releaseSeconds: 0.2,
          release: 0.35,
          setback: 0.05,
          retreat: 0.05,
        }),
        taken("sawA", "forearm"),
        act("useTool", {
          side: "right",
          prop: "sawA",
          on: work(-1.05),
          stroke: { type: "between", from: work(-1.05, 0.35), to: work(-1.05, 0.5) },
          count: 5,
          cycleSeconds: 0.7,
          approach: 0.45,
          recover: 0.45,
        }),
        act("putDown", {
          prop: "sawA",
          hand: "right",
          to: { ...SAW_A, y: SceneBuild.COUNTER_TOP },
          carry: 0.45,
          releaseSeconds: 0.2,
          release: 0.35,
          setback: 0.05,
          retreat: 0.05,
        }),
        taken("hammerA", "square"),
        act("useTool", {
          side: "right",
          prop: "hammerA",
          on: work(-1.05),
          count: 4,
          cycleSeconds: 0.65,
          approach: 0.45,
          recover: 0.45,
          stroke: { type: "pivot", angle: 45 },
        }),
        act("putDown", {
          prop: "hammerA",
          hand: "right",
          to: { ...HAMMER_A, y: SceneBuild.COUNTER_TOP },
          carry: 0.45,
          releaseSeconds: 0.2,
          release: 0.35,
          setback: 0.05,
          retreat: 0.05,
        }),
      ]),
      person("w2", "f1", -0.05, 0, 0, [
        taken("hammerB", "square"),
        act("useTool", {
          side: "right",
          prop: "hammerB",
          on: work(-0.15),
          count: 4,
          cycleSeconds: 0.65,
          approach: 0.45,
          recover: 0.45,
          stroke: { type: "pivot", angle: 45 },
        }),
        act("putDown", {
          prop: "hammerB",
          hand: "right",
          to: { ...HAMMER_B, y: SceneBuild.COUNTER_TOP },
          carry: 0.45,
          releaseSeconds: 0.2,
          release: 0.35,
          setback: 0.05,
          retreat: 0.05,
        }),
        act("wipe", {
          on: work(-0.05),
          hand: "right",
          count: 4,
          radius: 0.12,
          speed: 0.45,
          approachSeconds: 0.45,
          recoverSeconds: 0.45,
        }),
        act(
          "gesture",
          { ...SCENE_GESTURES.touchFace, region: "forehead" },
        ),
        taken("hammerB", "square"),
        act("useTool", {
          side: "right",
          prop: "hammerB",
          on: work(-0.15),
          count: 4,
          cycleSeconds: 0.65,
          approach: 0.45,
          recover: 0.45,
          stroke: { type: "pivot", angle: 45 },
        }),
      ]),
      // The hauling porter stands 0.35 m behind the trolley's push bar, which
      // lies 0.56 m behind its centre, as in park-a-cart, and pushes the empty
      // trolley 1.2 m on.
      person("w3", "m2", 1.5, -1, 0, [
        act("pushCart", {
          carrier: "trolley",
          handles: [
            { side: "left", site: "leftHandle" },
            { side: "right", site: "rightHandle" },
          ],
          resistance: { type: "weight", coefficient: ROLLING_RESISTANCE, load: 0 },
          to: to(1.5, 0.2),
          arrival: {
            position: { x: 1.5, y: 0, z: 1.11 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
          steps: { lead: "left", length: 0.45, period: 0.6, swing: 0.7, lift: 0.06 },
        }),
        act("nod", SCENE_GESTURES.nod),
      ]),
      // The carrying porter takes a basket by its handle from the counter
      // ahead, turns and carries it to the counter behind, setting it down in
      // line with the right shoulder.
      person("w4", "f2", -2.5, 1, 0, [
        act("pickUp", { prop: "basket", handle: "handle", hand: "right", lift: 0.08, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
        act("walk", { to: to(-2.5, -0.6), face: 180 }),
        act("putDown", {
          prop: "basket",
          hand: "right",
          to: { x: -2.32, y: SceneBuild.COUNTER_TOP, z: -0.9 },
          carry: 0.45,
          releaseSeconds: 0.2,
          release: 0.35,
          setback: 0.05,
          retreat: 0.05,
        }),
        act(
          "gesture",
          { ...SCENE_GESTURES.touchFace, region: "forehead" },
        ),
      ]),
    ],
    [
      object("bench", "createTable", "counter", -0.5, 0.65, 180, 0, { length: 1.8, mass: 65 }),
      tool("hammerA", "createHammer", HAMMER_A.x, HAMMER_A.z, {
        length: 0.32,
        gripDiameter: 0.028,
        mass: 0.6,
        headMass: 0.45,
      }),
      tool("sawA", "createHandSaw", SAW_A.x, SAW_A.z, {
        length: 0.55,
        blade: 0.42,
        bladeWidth: 0.1,
        gripDiameter: 0.028,
        mass: 0.45,
      }),
      tool("hammerB", "createHammer", HAMMER_B.x, HAMMER_B.z, {
        length: 0.32,
        gripDiameter: 0.028,
        mass: 0.6,
        headMass: 0.45,
      }),
      object("trolley", "createCart", "trolley", 1.5, -0.09, 0, 0, {
        handleHeight: 1, length: 1.15, width: 0.61, handleSpacing: 0.61, gripDiameter: 0.03, mass: 23,
      }),
      ...counter(
        "basket-counter",
        "basket",
        "createCarryBasket",
        undefined,
        -2.5,
        1,
        { mass: 0.8, wall: 0.006, grip: 0.02, clearance: 0.06 },
      ),
      object("shelf", "createTable", "counter", -2.5, -1.13, 0, 0, { length: 1.8, mass: 65 }),
    ],
  ),
  scene(
    {
      id: "driving-a-screw",
      title: "Driving a screw",
      summary:
        "A carpenter takes a screwdriver up from the bench in line with the forearm and drives a screw into the bench top.",
      setting: "work",
      roles: { w5: "carpenter" },
      needs: [],
    },
    "driving-a-screw",
    [
      person("w5", "f1", 0, 0, 0, [
        taken("driver", "forearm", {
          y: { x: 0, y: 1, z: 0 },
          z: { x: -1, y: 0, z: 0 },
        }),
        act("useTool", {
          side: "right",
          prop: "driver",
          on: { type: "site", entity: "bench", site: "top" },
          count: 4,
          cycleSeconds: 0.6,
          approach: 0.45,
          recover: 0.45,
          stroke: { type: "twist", angle: 90 },
        }),
      ]),
    ],
    [
      {
        ...object("bench", "createTable", "workbench", -0.1, 0.38, 180, 0, {
          height: 0.94,
          mass: 50,
        }),
        fixed: true,
      },
      { ...tool("driver", "createScrewdriver", -0.18, 0.18, { gripDiameter: 0.028 }), y: 0.94 },
    ],
  ),
];
