import { GALLERY_GAITS } from "../../playground/data/GALLERY_GAITS";
import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBearing,
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanGraspUse,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanMeeting,
  AutoMovieMotionHumanPace,
  AutoMovieMotionHumanReach,
  type AutoMovieMotionHumanWorkout,
} from "@automovie/motions";

import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import { SceneArchetype } from "../package/SceneArchetype";
import type { IScene } from "../structures/IScene";
import { READY_BOUNCE } from "./READY_BOUNCE";
import { ROLLING_RESISTANCE } from "./ROLLING_RESISTANCE";
import { prepareTabletop } from "./prepareTabletop";
import { SceneBuild } from "./SceneBuild";
import { SceneExercise } from "./SceneExercise";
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
  staged,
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
const CHARGE_SPEEDS = { walk: 1.6, trot: 3.4, canter: 6, gallop: 8 } as const;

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

/** Beats each turn of the partner dance takes, one pivot step a beat: one bar of four, the scene's choice. */
const TURN_BEATS: number = 4;

const HURRY = { stride: 1.1, armSwing: 1.2 } as const;
const SEAT_TIMING = { descent: 0.5, forward: 0.5, settle: 0.5 } as const;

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
    placement: { height: "waist", facing: "medial" },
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
    placement: { height: "waist", facing: "medial" },
    roles: [
      { name: "initiator", subject: "red", side: "right" },
      { name: "responder", subject: "blue", side: "right" },
    ],
  });

/** Where a wrestler stops to offer a hand. */
const WRESTLE_MARK = to(0, -0.21);

/** The leader's raised left hand, low enough above the crown for the follower to reach. */
const ARCH: IAutoMovieMotionFrameTarget = {
  type: "proportional",
  of: { type: "site", site: "crown" },
  axes: "heading",
  x: { shares: { shoulderHalfWidth: 1 } },
  y: { shares: { handBreadth: 2.25 } },
  z: { shares: { handBreadth: 1.5 } },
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
 * A one-hand tool lying level on the workshop's bench with its working end
 * toward the far side, where a pick-up takes it by its grip. Each tool stands
 * along +Y from the butt of its handle, so it is turned a quarter turn about
 * +X, its butt at the bench top.
 *
 * @param subject The tool's id.
 * @param producer The named tool producer.
 * @param params Its stated dimensions.
 * @returns The tool, to be laid on the bench.
 */
function tool(
  subject: string,
  producer: string,
  params: Record<string, IPlaygroundComposition.IObjectParameter>,
): prepareTabletop.IThing {
  return { subject, producer, params, rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 } };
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
            target: { type: "site", entity: "b", site: "face" },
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
        SceneExercise.row("closedHold", 1, [0.4, 0.4, 0.4]),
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
        SceneExercise.row("closedHold", 1, [0.4, 0.4, 0.4]),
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
          SCENE_GESTURES.watch,
          { anchor: "goodnight-watch" },
        ),
        act("look", {
          target: { type: "site", entity: "kid", site: "face" },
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
              x: { shares: { handBreadth: 1 } },
              y: { shares: { handBreadth: 0.5 } },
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
            target: { type: "site", entity: "gst", site: "face" },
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
        act("flinch", { ...SCENE_GESTURES.flinch, intensity: 0.4 }),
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
        act("casualStretch", SCENE_GESTURES.shoulderRoll),
        act("casualStretch", SCENE_GESTURES.neckRoll),
        act("squareShoulders", SCENE_GESTURES.squareShoulders),
        act("stand", { hold: 1.5, sway: 0 }),
      ]),
      person("uke", "m1", 0.09, 0.27, 188, [
        act("bow", { ...SCENE_GESTURES.bow, degrees: 30 }),
        act("casualStretch", SCENE_GESTURES.neckRoll),
        act("casualStretch", SCENE_GESTURES.shoulderRoll),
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
  staged(
    {
      id: "wrestling-reset",
      title: "Wrestling reset",
      summary:
        "Two wrestlers shake hands and rehearse a low cue and a standing reaction.",
      setting: "partner",
      roles: { red: "initiator", blue: "defender" },
      needs: [],
    },
    "exercise-grapple-singleLeg",
    { red: "m1", blue: "m2" },
    ({ red, blue }) => {
      // Two bent arms from the mark where Red offers a hand.
      const stand: SceneBuild.IFloorPoint = SceneBuild.apart(
        WRESTLE_MARK,
        { x: -0.46, z: 0.82 },
        0.94 * (SceneBuild.arm(red.measure) + SceneBuild.arm(blue.measure)),
      );
      return { performers: [
      person("red", red.body, 0, -2, 0, [
        // Let Blue complete the neck roll before Red offers a hand.
        act("dance", {
          kind: "bounce",
          bpm: 120,
          lead: 0.5,
          excursion: READY_BOUNCE,
          beats: bounceBeats(9),
        }),
        act("walk", { to: WRESTLE_MARK, face: 0 }),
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
      person("blue", blue.body, stand.x, stand.z, 165, [
        act("casualStretch", SCENE_GESTURES.shoulderRoll),
        act("casualStretch", SCENE_GESTURES.neckRoll),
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
    ], mutuals: [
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
    ] };
    },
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
            target: { type: "site", entity: "hur", site: "face" },
            recruit: "trunk",
            cue: "seen",
            rise: 0.35,
            hold: 0.6,
            fall: 0.35,
          },
          { anchor: "rescue-seen" },
        ),
        act("hurry", { to: to(0, 1), ...HURRY }),
        act("kneelBriefly", SCENE_GESTURES.oneKnee),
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
        act("flinch", { ...SCENE_GESTURES.flinch, intensity: 0.4 }),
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
        act("flinch", { ...SCENE_GESTURES.flinch, intensity: 0.4 }),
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
  staged(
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
    { rid: "f1" },
    ({ rid }) => ({ performers: [
      person("rid", rid.body, 0, -0.6, 90, [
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
    // pelvis no clear bearing region on it.
    objects: [
      SceneBuild.stock("horse", "saddledHorse", 0, 0, 90, {
        seatSize: 0.4572,
        stirrupDrop: SceneBuild.stirrupDrop(rid.measure),
      }),
    ] }),
  ),
  staged(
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
    Object.fromEntries(SQUADRON.map((_: ITrooper, k: number) => [`r${k}`, k % 2 === 0 ? "m1" : "f1"])),
    (cast) => ({ performers: SQUADRON.map((trooper: ITrooper, k: number) =>
      person(
        `r${k}`,
        cast[`r${k}`]!.body,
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
    objects: [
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
      // The ride-out's saddle, its leathers let down to each trooper's own leg.
      ...SQUADRON.map((trooper: ITrooper, k: number) => ({
        ...SceneBuild.stock(`h${k}`, "saddledHorse", trooper.x, trooper.z, 0, {
          seatSize: 0.4572,
          stirrupDrop: SceneBuild.stirrupDrop(cast[`r${k}`]!.measure),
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
    ] }),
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
        act("checkWatch", SCENE_GESTURES.watch),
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
          first: "foot",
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
          target: SCENE_GESTURES.phoneRead,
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
          first: "foot",
          gap: 0.02,
          settling: 0.25,
          transfer: 1.8,
          swing: 1,
          hold: 0.5,
        }),
        act("nod", SCENE_GESTURES.nod),
      ]),
    ],
    [SceneBuild.stock("car", "sedan", 0, 0)],
  ),
  staged(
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
    { w1: "m2", w2: "f1", w3: "m2", w4: "f2" },
    (cast, compiler) => {
      /** How far either carpenter stands from the middle of the bench, metres. */
      const apart: number = 0.45;
      const [w1, w2] = [cast.w1.measure, cast.w2.measure];
      // The one bench stands off the longer pair of feet of the two.
      const bench = SceneBuild.before(object("bench", "createTable", "counter", 0, 0, 0, 0, { length: 1.8, mass: 65 }),
        { x: -0.5, z: 0, yaw: 0, measure: SceneBuild.toes(w1) > SceneBuild.toes(w2) ? w1 : w2 },
        { gap: SceneBuild.STEP_BACK }, compiler);
      const top = prepareTabletop(bench, compiler);
      // Each tool lies before the right shoulder of its carpenter and is put back there.
      const hammerA = [-apart - w1.shoulderHalfWidth, 0.0875] as const;
      const sawA = [hammerA[0] + 0.1, 0.0875] as const;
      const hammerB = [apart - w2.shoulderHalfWidth, 0.0875] as const;
      const workA: number = -apart - w1.shoulderHalfWidth / 2;
      const workB: number = apart - w2.shoulderHalfWidth / 2;
      const { measure } = cast.w4;
      const basket = {
        subject: "basket", producer: "createCarryBasket",
        params: { mass: 0.8, wall: 0.006, grip: 0.02, clearance: 0.06 },
      } as const;
      const near = counter("basket-counter", { x: -2.5, z: 1, yaw: 0, measure }, [basket], compiler);
      // The counter behind, and the place on it that the basket is carried to.
      const [shelf, laid] = counter("shelf", { x: -2.5, z: -0.6, yaw: 180, measure }, [basket], compiler);
      return { performers: [
      // A step back from the bench's front edge: at 0.12 m the hips stood at
      // it, and a hand opening on a tool it lays back there swept a finger
      // into them.
      person("w1", cast.w1.body, -0.5 - apart, 0, 0, [
        taken("hammerA", "square"),
        act("useTool", {
          side: "right",
          prop: "hammerA",
          on: top.target(workA, 0.0675),
          count: 4,
          cycleSeconds: 0.65,
          approach: 0.45,
          recover: 0.45,
          stroke: { type: "pivot", angle: 45 },
        }),
        act("putDown", {
          type: "world",
          prop: "hammerA",
          hand: "right",
          to: top.at(...hammerA),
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
          on: top.target(workA, 0.0675),
          stroke: { type: "between", from: top.target(workA, 0.0175), to: top.target(workA, 0.1675) },
          count: 5,
          cycleSeconds: 0.7,
          approach: 0.45,
          recover: 0.45,
        }),
        act("putDown", {
          type: "world",
          prop: "sawA",
          hand: "right",
          to: top.at(...sawA),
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
          on: top.target(workA, 0.0675),
          count: 4,
          cycleSeconds: 0.65,
          approach: 0.45,
          recover: 0.45,
          stroke: { type: "pivot", angle: 45 },
        }),
        act("putDown", {
          type: "world",
          prop: "hammerA",
          hand: "right",
          to: top.at(...hammerA),
          carry: 0.45,
          releaseSeconds: 0.2,
          release: 0.35,
          setback: 0.05,
          retreat: 0.05,
        }),
      ]),
      person("w2", cast.w2.body, -0.5 + apart, 0, 0, [
        taken("hammerB", "square"),
        act("useTool", {
          side: "right",
          prop: "hammerB",
          on: top.target(workB, 0.0675),
          count: 4,
          cycleSeconds: 0.65,
          approach: 0.45,
          recover: 0.45,
          stroke: { type: "pivot", angle: 45 },
        }),
        act("putDown", {
          type: "world",
          prop: "hammerB",
          hand: "right",
          to: top.at(...hammerB),
          carry: 0.45,
          releaseSeconds: 0.2,
          release: 0.35,
          setback: 0.05,
          retreat: 0.05,
        }),
        act("wipe", {
          on: top.target(apart, 0.0675),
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
          on: top.target(workB, 0.0675),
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
      person("w3", cast.w3.body, 1.5, -1, 0, [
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
      person("w4", cast.w4.body, -2.5, 1, 0, [
        act("pickUp", { prop: "basket", handle: "handle", hand: "right", lift: 0.08, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
        act("walk", { to: to(-2.5, -0.6), face: 180 }),
        act("putDown", {
          type: "world",
          prop: "basket",
          hand: "right",
          to: { x: laid!.x, y: laid!.y!, z: laid!.z },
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
    objects: [
      bench,
      top.lay(tool("hammerA", "createHammer", {
        length: 0.32,
        gripDiameter: 0.028,
        mass: 0.6,
        headMass: 0.45,
      }), ...hammerA),
      top.lay(tool("sawA", "createHandSaw", {
        length: 0.55,
        blade: 0.42,
        bladeWidth: 0.1,
        gripDiameter: 0.028,
        mass: 0.45,
      }), ...sawA),
      top.lay(tool("hammerB", "createHammer", {
        length: 0.32,
        gripDiameter: 0.028,
        mass: 0.6,
        headMass: 0.45,
      }), ...hammerB),
      object("trolley", "createCart", "trolley", 1.5, -0.09, 0, 0, {
        handleHeight: 1, length: 1.15, width: 0.61, handleSpacing: 0.61, gripDiameter: 0.03, mass: 23,
      }),
      ...near,
      shelf!,
    ] };
    },
  ),
  staged(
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
    { w5: "f1" },
    ({ w5 }, compiler) => {
      const { measure } = w5;
      const right: number = -measure.shoulderHalfWidth;
      const stock = object("bench", "createTable", "workbench", 0, 0, 0, 0, { height: 0.94, mass: 50 });
      const front: number = SceneArchetype.model(stock, undefined, compiler).affordance("front").frame.translation.z;
      // The screw goes into the middle of the top, two thirds of the arm ahead and
      // half way to the right shoulder, so the feet stand under the front edge.
      const bench = {
        ...SceneBuild.before(stock, { x: 0, z: 0, yaw: 0, measure },
          { distance: 0.66 * SceneBuild.arm(measure) - front, left: right / 2 }, compiler),
        fixed: true,
      };
      return {
        performers: [
          person("w5", w5.body, 0, 0, 0, [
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
        objects: [
          bench,
          prepareTabletop(bench, compiler).lay(tool("driver", "createScrewdriver", { gripDiameter: 0.028 }), right / 2, 0.1175),
        ],
      };
    },
  ),
];
