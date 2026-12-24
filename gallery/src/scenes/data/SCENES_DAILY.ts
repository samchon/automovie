import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanGesture,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanPace,
  AutoMovieMotionHumanReach,
  type AutoMovieMotionHumanReaction,
  AutoMovieMotionHumanSocial,
} from "@automovie/motions";

import type { IScene } from "../structures/IScene";
import { HUSH } from "./HUSH";
import { prepareTabletop } from "./prepareTabletop";
import { SceneBuild } from "./SceneBuild";
import { SCENE_GESTURES } from "./SCENE_GESTURES";

const { act, object, person, scene, seat, staged, to, worn }: typeof SceneBuild =
  SceneBuild;

/**
 * Each diner returns the mug to its place on the right of the setting: left of
 * the table's middle and behind its front edge, metres. They sit at the ends.
 */
const TABLE_LENGTH: number = 1.2;
const ANA_MUG = [TABLE_LENGTH / 2 - 0.15, 0.28] as const;
const BEN_MUG = [0.15 - TABLE_LENGTH / 2, 0.52] as const;

/**
 * How far the edge of a table lies ahead of the middle of a seat, as a share of the
 * sitter's thigh: over the lap, or just past the knees of someone who only sits there.
 */
const LAP: number = 0.75;
const KNEES: number = 1.1;

/** From the middle of a dining chair forward to where its diner stands before sitting, metres. */
const CHAIR_STAND: number = 0.24;

/**
 * A jolt from the front that sends a performer facing +Z back a recovery step:
 * the impulse in world newton-seconds, a moment on the entry footing, and the
 * time to catch it.
 */
const STUMBLE_BACK: AutoMovieMotionHumanReaction.IBalanceRecovery = {
  impulse: { x: 0, y: 0, z: -30 },
  wait: 0.2,
  recover: 1.2,
};

const CIG_FLAME: IAutoMovieMotionHumanEffectorHeld = {
  type: "held",
  prop: "cig",
  site: "flame",
};

/**
 * Two taps of the held cigarette flame onto the ashtray, each from 4 cm above
 * it, then withdraw.
 */
function tapAsh(ashtray: IAutoMovieMotionFrameTarget): IAutoMovieMotionHumanGesture.IStroke {
  const above: IAutoMovieMotionFrameTarget = {
    type: "offset",
    of: ashtray,
    transform: {
      position: { x: 0, y: 0.04, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
  return {
    clock: {
      phases: [
        { name: "prepare", length: 0.4, fixed: true, event: false },
        { name: "strokeStart", length: 0.6, fixed: true },
        { name: "strokeEnd", length: 0, still: true, fixed: true },
        { name: "retract", length: 0.4, fixed: true },
      ],
    },
    operations: [
      AutoMovieMotionHumanReach.arm<IAutoMovieMotionHumanGesture.Instant>({
        side: "right",
        back: "end",
        stages: [
          {
            type: "goal",
            start: "strokeStart",
            goal: { effector: CIG_FLAME, target: above, align: "contact" },
          },
          {
            type: "stroke",
            start: "strokeStart",
            end: "strokeEnd",
            count: 2,
            stroke: {
              type: "between",
              from: { effector: CIG_FLAME, target: above, align: "contact" },
              to: { effector: CIG_FLAME, target: ashtray, align: "contact" },
            },
          },
          {
            type: "goal",
            start: "strokeEnd",
            end: "retract",
            goal: { effector: CIG_FLAME, target: above, align: "contact" },
          },
        ],
      }),
      AutoMovieMotionHumanCustody.prepareCarry<IAutoMovieMotionHumanGesture.Instant>({
        prop: "cig",
        sides: ["right"],
        start: "start",
        end: "end",
      }),
    ],
  };
}

/** Press the held cigarette flame onto the ashtray to stub it out, then withdraw. */
function stubOut(ashtray: IAutoMovieMotionFrameTarget): IAutoMovieMotionHumanGesture.IStroke {
  return {
    clock: {
      phases: [
        { name: "prepare", length: 0.4, fixed: true, event: false },
        { name: "strokeStart", length: 0, fixed: true },
        { name: "strokeEnd", length: 0.6, still: true, fixed: true },
        { name: "retract", length: 0.4, fixed: true },
      ],
    },
    operations: [
      AutoMovieMotionHumanReach.arm<IAutoMovieMotionHumanGesture.Instant>({
        side: "right",
        back: "end",
        stages: [
          {
            type: "goal",
            start: "strokeStart",
            end: "retract",
            touch: true,
            goal: { effector: CIG_FLAME, target: ashtray, align: "contact" },
          },
        ],
      }),
      AutoMovieMotionHumanCustody.prepareCarry<IAutoMovieMotionHumanGesture.Instant>({
        prop: "cig",
        sides: ["right"],
        start: "start",
        end: "end",
      }),
    ],
  };
}

const BRACE_IMPACT = { prepare: 0.5, hold: 1.5 } as const;
const STROLL = { stride: 1.05, armSwing: 0.8 } as const;
const TRUDGE = { stride: 0.8, armSwing: 0.5 } as const;
const SEAT_TIMING = { descent: 0.5, forward: 0.5, settle: 0.5 } as const;

const SELFIE_FRAME: IAutoMovieMotionFrameTarget = {
  type: "proportional",
  of: { type: "link", link: "chest" },
  axes: "heading",
  x: { shares: { shoulderHalfWidth: -0.4 } },
  y: { shares: { upperArm: 0.5 } },
  z: { shares: { forearm: 1.4 } },
};

const FAN_FROM: IAutoMovieMotionFrameTarget = {
  type: "proportional",
  of: { type: "site", site: "cheekRight" },
  axes: "heading",
  x: { shares: { handBreadth: -1.5 } },
  z: { shares: { handBreadth: 1.25 } },
};

const FAN_TO: IAutoMovieMotionFrameTarget = {
  type: "proportional",
  of: { type: "site", site: "cheekRight" },
  axes: "heading",
  x: { shares: { handBreadth: -2.25 } },
  y: { shares: { handBreadth: 0.5 } },
  z: { shares: { handBreadth: 1.75 } },
};

/** Each of the three kisses of a farewell. */
const FAREWELL_KISS = { approach: 0.45, hold: 0.32, withdraw: 0.45 } as const;
const KISS_SECONDS: number = FAREWELL_KISS.approach + FAREWELL_KISS.hold + FAREWELL_KISS.withdraw;

/** Between a forehead that is offered and the kiss, and again after it. */
const KISS_BEAT_SECONDS = 0.55;

/** The head goes over to the shoulder, stays there and comes back, for as long as the kiss each. */
const OFFER_CHEEK_SECONDS: number = 3 * KISS_SECONDS;

/** The eyes are down for the kiss with a beat on either side. */
const OFFER_FOREHEAD = { rise: 0.4, hold: KISS_SECONDS + 2 * KISS_BEAT_SECONDS, fall: 0.4 };

/** Stillness after an offered cheek or forehead. */
const OFFER_REST_SECONDS = 0.1;

const FAREWELL_FIST = [
  { performer: "tia", action: "farewell-fist-tia", role: "initiator", side: "right" },
  { performer: "val", action: "farewell-fist-val", role: "responder", side: "right" },
] as const;

const FAREWELL_PINKY = [
  { performer: "tia", action: "farewell-pinky-tia", role: "initiator", side: "right" },
  { performer: "val", action: "farewell-pinky-val", role: "responder", side: "right" },
] as const;
const FAREWELL_SEAL = {
  ...AutoMovieMotionHumanSocial.PINKY_PROMISE.seal, bounces: 1, stampSeconds: 0.3, pressSeconds: 0.3,
} as const;

/** The everyday scenes composed from shipped templates and placed objects. */
export const SCENES_DAILY: readonly IScene[] = [
  scene(
    {
      id: "balance-rehearsal",
      title: "Balance rehearsal",
      summary:
        "A performer braces for a jolt and stumbles back twice, then nods and steps clear.",
      setting: "everyday",
      roles: { passenger: "passenger" },
      needs: [],
    },
    "balance-rehearsal",
    [
      person("passenger", "m1", 0, 0, 0, [
        act("braceForImpact", BRACE_IMPACT),
        act("balanceRecovery", STUMBLE_BACK),
        act("shakeHead", SCENE_GESTURES.shakeHead),
        // The stumble's recovery step took him back; he walks back onto his
        // mark (the bound step is the fighting guard's).
        act("walk", { to: to(0, 0) }),
        act("braceForImpact", BRACE_IMPACT),
        act("balanceRecovery", STUMBLE_BACK),
        act("nod", SCENE_GESTURES.nod),
        act("walk", { to: to(1, 0) }),
      ]),
    ],
  ),
  scene(
    {
      id: "rehearsing-reactions",
      title: "Rehearsing reactions",
      summary:
        "One actor crosses and nods while the other rehearses tears; he applauds and she bows.",
      setting: "everyday",
      roles: { walker: "actor", partner: "actor" },
      needs: [],
    },
    "rehearsing-reactions",
    [
      person("walker", "m1", -0.75, 0, 0, [
        act("stand", { hold: 0.3 }),
        act(
          "walk",
          { to: to(-0.75, 2) },
          { over: [act("headTilt", { degrees: 20, duration: 1.2 })] },
        ),
        act("look", {
          target: { type: "site", entity: "partner", site: "face" },
          cue: "signal",
          rise: 0.3,
          hold: 0.6,
          fall: 0.3,
        }),
        act("nod", SCENE_GESTURES.nod),
        act(
          "walk",
          { to: to(-0.75, 0) },
          { over: [act("headTilt", { degrees: 20, duration: 1.2 })] },
        ),
        act("look", {
          target: { type: "site", entity: "partner", site: "face" },
          cue: "signal",
          rise: 0.3,
          hold: 0.8,
          fall: 0.3,
        }),
        act("clap", SCENE_GESTURES.clap),
        act("gestureThumbsUp", SCENE_GESTURES.sign),
      ]),
      person("partner", "f1", 0.75, 1, 0, [
        act("touch", {
          approach: 0.35,
          hold: 0.8,
          withdraw: 0.35,
          hands: [
            {
              side: "right",
              surface: "palm",
              target: { type: "site", site: "face" },
            },
          ],
        }),
        act("touch", {
          approach: 0.35,
          hold: 0.8,
          withdraw: 0.35,
          hands: [
            {
              side: "right",
              surface: "indexTip",
              shape: "point",
              target: { type: "site", site: "cheekRight" },
              repeat: {
                count: 2,
                stroke: {
                  type: "between",
                  from: {
                    effector: { type: "hand", side: "right", surface: "indexTip" },
                    target: { type: "site", site: "cheekRight" },
                  },
                  to: {
                    effector: { type: "hand", side: "right", surface: "indexTip" },
                    target: {
                      type: "proportional",
                      of: { type: "site", site: "cheekRight" },
                      axes: "heading",
                      y: { shares: { handBreadth: -0.35 } },
                    },
                  },
                },
              },
            },
          ],
        }),
        act("look", {
          target: { type: "site", entity: "walker", site: "face" },
          rise: 0.3,
          hold: 0.6,
          fall: 0.3,
        }),
        act("touch", {
          approach: 0.35,
          hold: 0.8,
          withdraw: 0.35,
          hands: [
            {
              side: "right",
              surface: "palm",
              target: { type: "site", site: "forehead" },
            },
          ],
        }),
        act("touch", {
          approach: 0.35,
          hold: 0.8,
          withdraw: 0.35,
          hands: [
            {
              side: "right",
              surface: "palm",
              target: { type: "site", site: "face" },
            },
          ],
        }),
        act("touch", {
          approach: 0.35,
          hold: 0.8,
          withdraw: 0.35,
          hands: [
            {
              side: "left",
              surface: "indexTip",
              shape: "point",
              target: { type: "site", site: "cheekLeft" },
              repeat: {
                count: 2,
                stroke: {
                  type: "between",
                  from: {
                    effector: { type: "hand", side: "left", surface: "indexTip" },
                    target: { type: "site", site: "cheekLeft" },
                  },
                  to: {
                    effector: { type: "hand", side: "left", surface: "indexTip" },
                    target: {
                      type: "proportional",
                      of: { type: "site", site: "cheekLeft" },
                      axes: "heading",
                      y: { shares: { handBreadth: -0.35 } },
                    },
                  },
                },
              },
            },
          ],
        }),
        act("bow", SCENE_GESTURES.bow),
      ]),
    ],
  ),
  staged(
    {
      id: "cafe",
      title: "Café",
      summary:
        "Two friends sit down at the ends of a table and each lifts a mug, sips and sets it down; one nods and lays a hand on her heart, the other checks a phone; a third walks round the table, clasps his hands and waves them over.",
      setting: "everyday",
      roles: { ana: "friend", ben: "friend", cal: "latecomer" },
      needs: [],
      featured: 5,
    },
    "cafe",
    { ana: "f1", ben: "m1", cal: "m2" },
    ({ ana, ben, cal }, compiler) => {
      const table = { ...object("table", "createTable", "dining", 0, 1.5, 0, 0, { length: TABLE_LENGTH, mass: 34 }), fixed: true };
      // Each chair stands off its end of the table by the lap of who sits there.
      const chairA: number = -TABLE_LENGTH / 2 - LAP * ana.measure.thigh;
      const chairB: number = TABLE_LENGTH / 2 + LAP * ben.measure.thigh;
      const top = prepareTabletop(table, compiler);
      return {
        performers: [
          person("ana", ana.body, chairA + CHAIR_STAND, 1.5, 90, [
            act("everydaySit", { seat: seat("chairA"), ...SEAT_TIMING, hold: 1 }),
            act("pickUp", {
              prop: "mugA",
              handle: "handle",
              hand: "right",
              lift: 0.08,
              reach: 0.45,
              gripClosed: 0.12,
              liftOff: 0.2,
              lifted: 0.35,
              carry: SceneBuild.carryTarget("right"),
              use: SceneBuild.DRINK_USE,
            }),
            act("handToFace", {
              approach: 0.45,
              hold: 0,
              recover: 0.45,
              hand: "right",
              region: "mouth",
              contact: "drink",
              arrival: "atMouth",
              prop: "mugA",
              site: "lip",
              strokeSeconds: 1.71,
            }),
            act("putDown", {
              type: "world",
              prop: "mugA",
              hand: "right",
              to: top.at(...ANA_MUG),
              carry: 0.45,
              releaseSeconds: 0.2,
              release: 0.35,
              setback: 0.05,
              retreat: 0.05,
            }),
            act("nod", SCENE_GESTURES.nod),
            act("handOnHeart", { side: "right", approach: 0.4, hold: 0.8, withdraw: 0.4 }),
          ]),
          person("ben", ben.body, chairB - CHAIR_STAND, 1.5, 270, [
            act("everydaySit", { seat: seat("chairB"), ...SEAT_TIMING, hold: 1 }),
            act("checkPhone", {
              approach: 0.45,
              hold: 2,
              recover: 0.45,
              hand: "right",
              head: 18,
              target: SCENE_GESTURES.phoneRead,
            }),
            act("pickUp", {
              prop: "mugB",
              handle: "handle",
              hand: "right",
              lift: 0.08,
              reach: 0.45,
              gripClosed: 0.12,
              liftOff: 0.2,
              lifted: 0.35,
              carry: SceneBuild.carryTarget("right"),
              use: SceneBuild.DRINK_USE,
            }),
            act("handToFace", {
              approach: 0.45,
              hold: 0,
              recover: 0.45,
              hand: "right",
              region: "mouth",
              contact: "drink",
              arrival: "atMouth",
              prop: "mugB",
              site: "lip",
              strokeSeconds: 1.71,
            }),
            act("putDown", {
              type: "world",
              prop: "mugB",
              hand: "right",
              to: top.at(...BEN_MUG),
              carry: 0.45,
              releaseSeconds: 0.2,
              release: 0.35,
              setback: 0.05,
              retreat: 0.05,
            }),
          ]),
          person("cal", cal.body, 3, -1, 0, [
            act("stroll", { to: to(0.6, 2.6), via: [to(2.2, 2.6)], ...STROLL }),
            act("rest", { left: "claspedFront", right: "claspedFront", hold: 1.5, approach: 0.35 }),
            act("beckon", SCENE_GESTURES.beckon),
          ]),
        ],
        objects: [
          table,
          { ...object("chairA", "createSeat", "dining", chairA, 1.5, 90, 0, { mass: 5 }), fixed: true },
          { ...object("chairB", "createSeat", "dining", chairB, 1.5, 270, 0, { mass: 5 }), fixed: true },
          // The +Z lip faces the diner and the +X handle opens to the right.
          top.lay({
            subject: "mugA", producer: "createDrinkware", kind: "mug", yaw: 90,
            params: { wall: 0.004, handleLoop: 0.052, handleOpening: 0.03, handleDiameter: 0.012, mass: 0.31 },
          }, ...ANA_MUG),
          top.lay({
            subject: "mugB", producer: "createDrinkware", kind: "mug", yaw: 270,
            params: { wall: 0.004, handleLoop: 0.052, handleOpening: 0.03, handleDiameter: 0.012, mass: 0.31 },
          }, ...BEN_MUG),
        ],
      };
    },
  ),
  staged(
    {
      id: "office",
      title: "Office",
      summary:
        "Two people at work: one types seated at a desk, rubs their eyes, gets up and thinks; the other checks a watch at a desk, shifts, takes a call, gets up, walks to the wall and switches the light.",
      setting: "everyday",
      roles: { dee: "writer", eli: "colleague" },
      needs: [],
      practicalLights: [
        {
          prop: "lamp",
          emitter: "light",
          on: { subject: "eli", action: "operate", event: "stroke" },
          color: 0xffdf9d,
          intensity: 8,
        },
      ],
    },
    "office",
    { dee: "f2", eli: "m2" },
    ({ dee, eli }, compiler) => {
      const chairD = { ...object("chairD", "createSeat", "office", -1.2, 0.08, 0, 0, { mass: 14, seatWidth: 0.48 }), fixed: true };
      const chairE = { ...object("chairE", "createSeat", "office", 1, -0.15, 0, 0, { mass: 14, seatWidth: 0.48 }), fixed: true };
      // Its front edge lies over the typist's lap, and the keyboard behind it.
      const deskD = {
        ...SceneBuild.before(object("deskD", "createTable", "desk", 0, 0, 0, 0, { depth: 0.7, length: 1.4, mass: 30 }),
          { ...chairD, measure: dee.measure }, { distance: LAP * dee.measure.thigh }, compiler),
        fixed: true,
      };
      const deskE = {
        ...SceneBuild.before(object("deskE", "createTable", "desk", 0, 0, 0, 0, { length: 1.4, mass: 30 }),
          { ...chairE, measure: eli.measure }, { distance: KNEES * eli.measure.thigh }, compiler),
        fixed: true,
      };
      const top = prepareTabletop(deskD, compiler);
      return {
        performers: [
          person("dee", dee.body, -1.2, 0.3, 0, [
            act("everydaySit", { seat: seat("chairD"), ...SEAT_TIMING, hold: 0.5 }),
            act("typeText", { keyboard: "keyboard", text: "the scene opens" }),
            act("rubEyes", {
              approach: 0.45,
              hold: 0.3,
              recover: 0.45,
              hand: "right",
              strokes: 2,
              strokeSeconds: 0.7,
            }),
            // The thinker's pose is a standing rest, so she gets up first.
            act("rise", SCENE_GESTURES.rise),
            act("thinking", { hold: 1.5, approach: 0.35 }),
          ]),
          person("eli", eli.body, 1, 0.15, 0, [
            act("everydaySit", { seat: seat("chairE"), ...SEAT_TIMING, hold: 0.5 }),
            act("checkWatch", SCENE_GESTURES.watch),
            act("shift", { by: 0.1, seatOff: 0.16, seatContact: 0.71, seconds: 0.9 }),
            act("handToFace", {
              approach: 0.45,
              hold: 3,
              recover: 0.45,
              hand: "right",
              region: "earRight",
              contact: "phone",
              arrival: "atEar",
              strokeSeconds: 0,
            }),
            act("rise", SCENE_GESTURES.rise),
            act("approach", {
              target: { kind: "prop", subject: "switch", point: "upper" },
              at: 0.15,
            }),
            act("operate", {
              type: "drive",
              target: { type: "site", entity: "switch", site: "upper" },
              effector: { type: "hand", side: "right", surface: "indexTip" },
              // The rocker tips about its middle until its upper end is all the way in.
              mechanism: { type: "swing", angle: "forwardStop" },
              reach: 0.35,
              stroke: 0.15,
              relax: 0.35,
            }),
          ]),
        ],
        objects: [
          deskD,
          chairD,
          // Turned half round, so its typist's +Z side faces the chair.
          top.lay({ subject: "keyboard", producer: "createDesktopKeyboard", yaw: 180, params: { margin: 0.01 } }, 0, 0.08),
          deskE,
          chairE,
          object("switch", "createSwitch", "rocker", 2.2, 0, 270, 0, {
            size: 0.105, width: 0.04, tilt: 4, faceDepth: 0.006, plateDepth: 0.004, margin: 0.015, mass: 0.075,
          }),
          // Its front face lies at the back of the switch's plate.
          {
            ...object("wall", "createWall", "low", 2.25, 0, 270, 0, { height: 1.5, length: 0.9, thickness: 0.1, mass: 324 }),
            fixed: true,
          },
          top.lay({ subject: "lamp", producer: "createLight", kind: "tableLamp", params: { mass: 0.81 } }, -0.25, 0.52),
        ],
      };
    },
  ),
  scene(
    {
      id: "morning-routine",
      title: "Morning routine",
      summary:
        "Someone wakes up: a big stretch, rubbing the eyes, a shave and a look at the watch.",
      setting: "everyday",
      roles: { fay: "early riser" },
      needs: [],
    },
    "morning",
    [
      person("fay", "f1", 0, 0, 0, [
        // The waking stretch: both arms overhead, bending to one side.
        act("stretch", {
          kind: "overheadSide",
          side: "right",
          share: 0.35,
          shoulder: 155,
          elbow: 15,
          enter: 0.7,
          hold: 1,
          release: 0.7,
        }),
        act("rubEyes", {
          approach: 0.45,
          hold: 0.3,
          recover: 0.45,
          hand: "right",
          strokes: 2,
          strokeSeconds: 0.7,
        }),
        act("touch", {
          approach: 0.35,
          hold: 0.9,
          withdraw: 0.35,
          hands: [
            {
              side: "right",
              surface: "palm",
              target: { type: "site", site: "jawRight" },
              repeat: {
                count: 3,
                stroke: {
                  type: "between",
                  from: {
                    effector: { type: "hand", side: "right", surface: "palm" },
                    target: { type: "site", site: "jawRight" },
                  },
                  to: {
                    effector: { type: "hand", side: "right", surface: "palm" },
                    target: {
                      type: "proportional",
                      of: { type: "site", site: "jawRight" },
                      axes: "heading",
                      y: { shares: { handBreadth: 0.35 } },
                    },
                  },
                },
              },
            },
          ],
        }),
        act("checkWatch", SCENE_GESTURES.watch),
      ]),
    ],
  ),
  staged(
    {
      id: "smoking-break",
      title: "Smoking break",
      summary:
        "Two colleagues smoke at a counter; one stubs out, the other talks and checks his watch.",
      setting: "everyday",
      roles: { gus: "smoker", hal: "colleague" },
      needs: [],
    },
    "smoke",
    { gus: "m2", hal: "m1" },
    ({ gus, hal }, compiler) => {
      const right: number = -gus.measure.shoulderHalfWidth;
      const counter = SceneBuild.before(object("counter", "createTable", "counter", 0, 0, 0, 0, { length: 1.8, mass: 65 }),
        { x: 0, z: 0.12, yaw: 0, measure: gus.measure }, {}, compiler);
      const top = prepareTabletop(counter, compiler);
      const ashtray = top.target(right / 2, 0.1675);
      return {
        performers: [
          person("gus", gus.body, 0, 0.12, 0, [
            act("pickUp", { prop: "cig", handle: "grip", hand: "right", lift: 0.08, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
            act("smoke", {
              approach: 0.45,
              hold: 1.8,
              recover: 0.45,
              hand: "right",
              prop: "cig",
              point: "mouth",
            }),
            act("gesture", tapAsh(ashtray)),
            act("smoke", {
              approach: 0.45,
              hold: 1.8,
              recover: 0.45,
              hand: "right",
              prop: "cig",
              point: "mouth",
            }),
            act("gesture", stubOut(ashtray)),
            act("touch", {
              approach: 0.4,
              hold: 0.8,
              withdraw: 0.4,
              hands: [
                {
                  side: "left",
                  surface: "indexTip",
                  shape: "point",
                  target: { type: "site", site: "nape" },
                  repeat: {
                    count: 2,
                    stroke: {
                      type: "between",
                      from: {
                        effector: { type: "hand", side: "left", surface: "indexTip" },
                        target: { type: "site", site: "nape" },
                      },
                      to: {
                        effector: { type: "hand", side: "left", surface: "indexTip" },
                        target: {
                          type: "proportional",
                          of: { type: "site", site: "nape" },
                          axes: "heading",
                          x: { shares: { handBreadth: 0.3 } },
                        },
                      },
                    },
                  },
                },
              ],
            }),
          ]),
          person("hal", hal.body, 1.1, 0.6, 270, [
            act("lightCigarette", {
              approach: 0.45,
              hold: 0.8,
              recover: 0.45,
              hand: "right",
              target: {
                type: "proportional",
                of: { type: "site", site: "mouth" },
                axes: "heading",
                z: { shares: { handBreadth: 1.25 } },
              },
            }),
            act("rest", { left: "pocket", right: "pocket", hold: 0.9, approach: 0.35 }),
            act("look", {
              target: { type: "site", entity: "gus", site: "face" },
              rise: 0.3,
              hold: 0.6,
              fall: 0.3,
            }),
            act("palmsUp", SCENE_GESTURES.palmsUp),
            act("rest", { left: "crossed", right: "crossed", hold: 1.1, approach: 0.35, close: 0.14 }),
            act("nod", SCENE_GESTURES.nod),
            act("thinking", { hold: 1.1, approach: 0.35 }),
            act("stand", { hold: 0.75 }),
            act("shrug", SCENE_GESTURES.shrug),
            act("checkWatch", SCENE_GESTURES.watch),
          ]),
        ],
        objects: [
          counter,
          top.lay({
            subject: "cig", producer: "createCigarette", yaw: 90,
            params: { length: 0.084, diameter: 0.0079, filter: 0.025, mass: 0.0009 },
          }, right, 0.0875),
        ],
      };
    },
  ),
  scene(
    {
      id: "tourists",
      title: "Tourists",
      summary:
        "Three tourists stroll and stop: one fans herself, raises the camera hanging at her chest and takes a photograph, then waves the others over; one takes a selfie and fans himself; one checks her phone and gives a thumbs up.",
      setting: "everyday",
      roles: { ivy: "photographer", jay: "tourist", kit: "tourist" },
      needs: [],
    },
    "tourists",
    [
      person("ivy", "f2", -1, 0, 0, [
        act("stroll", { to: to(-1, 2), ...STROLL }),
        act("fanSelf", {
          approach: 0.4,
          hold: 0.3,
          recover: 0.4,
          hand: "right",
          target: FAN_FROM,
          to: FAN_TO,
          strokes: 6,
          strokeSeconds: 1.5,
        }),
        act("pickUp", {
          prop: "camera",
          handle: "grip",
          hand: "right",
          lift: 0.05,
          reach: 0.45,
          gripClosed: 0.12,
          liftOff: 0.2,
          lifted: 0.35,
          carry: SceneBuild.carryTarget("right"),
          use: { tip: "screen", line: "across", at: { type: "region", region: "noseBridge" } },
        }),
        act("photograph", {
          prop: "camera",
          approach: 0.5,
          hold: 0.8,
          recover: 0.5,
          target: {
            type: "world",
            transform: {
              position: { x: -1, y: 1.6, z: 6 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          },
        }),
        act("beckon", { ...SCENE_GESTURES.beckon, side: "left" }),
      ]),
      person("jay", "m1", 0, -0.5, 0, [
        act("stroll", { to: to(0, 1.6), ...STROLL }),
        act("selfie", {
          approach: 0.45,
          hold: 0.9,
          recover: 0.45,
          hand: "right",
          target: SELFIE_FRAME,
        }),
        act("fanSelf", {
          approach: 0.4,
          hold: 0.3,
          recover: 0.4,
          hand: "right",
          target: FAN_FROM,
          to: FAN_TO,
          strokes: 6,
          strokeSeconds: 1.5,
        }),
      ]),
      person("kit", "f1", 1, 0, 0, [
        act("stroll", { to: to(1, 2.2), ...STROLL }),
        act("checkPhone", {
          approach: 0.45,
          hold: 2,
          recover: 0.45,
          hand: "right",
          head: 18,
          target: SCENE_GESTURES.phoneRead,
        }),
        act("gestureThumbsUp", SCENE_GESTURES.sign),
      ]),
    ],
    [
      worn("camera", "createCamera", undefined, "ivy", "chest", {
        x: 0,
        y: 0,
        z: 0.14,
      }),
    ],
  ),
  scene(
    {
      id: "picnic",
      title: "Picnic",
      summary:
        "Four friends on the grass: two sit, cross-legged and on the floor, and raise a mimed cup to drink; one kneels, sits back and nods; one lies still.",
      setting: "everyday",
      roles: { lea: "friend", max: "friend", nia: "friend", oto: "friend" },
      needs: [],
    },
    "picnic",
    [
      person("lea", "f1", -1, 0, 45, [
        act("sitCrossLegged", { lead: "right", side: "right", kneel: 1.2, stage: 1.2, hold: 1 }),
        act("handToFace", {
          approach: 0.45,
          hold: 0,
          recover: 0.45,
          hand: "right",
          region: "mouth",
          contact: "drink",
          arrival: "atMouth",
          strokeSeconds: 1.71,
        }),
      ]),
      person("max", "m1", 1, 0, 315, [
        act("sitOnFloor", { lead: "left", side: "left", kneel: 1.2, stage: 1.2, hold: 1 }),
        act("handToFace", {
          approach: 0.45,
          hold: 0,
          recover: 0.45,
          hand: "right",
          region: "mouth",
          contact: "drink",
          arrival: "atMouth",
          strokeSeconds: 1.71,
        }),
      ]),
      person("nia", "f2", 0, 1.4, 180, [
        act("kneelSit", {
          knee: "right",
          step: 0.5,
          lower: 0.5,
          settle: 0.5,
          hands: 0.5,
          hold: 3,
          posture: {},
        }),
        act("nod", SCENE_GESTURES.nod),
      ]),
      person("oto", "m2", 0, -1.2, 0, [
        act("lieStill", { kind: "supine", lead: "right", side: "right", kneel: 1.2, stage: 1.2, hold: 2 }),
      ]),
    ],
  ),
  scene(
    {
      id: "fright",
      title: "A fright",
      summary:
        "A bang startles four passers-by: one takes cover, one braces, one dives flat, one kneels.",
      setting: "everyday",
      roles: {
        pat: "passer-by",
        quy: "passer-by",
        ray: "passer-by",
        sue: "passer-by",
      },
      needs: [],
    },
    "fright",
    [
      person("pat", "m2", -1.5, 0, 0, [
        act("walk", { to: to(-1.5, 1.5) }),
        // The others finish checking the phone and watch before reacting.
        act("stand", { hold: 3.5 }),
        act("flinch", { ...SCENE_GESTURES.flinch, intensity: 1 }, { anchor: "fr-bang" }),
        act("crouch", {
          depth: { type: "knee", degrees: 145 },
          pitch: 25,
          descend: 0.7,
          hold: 1,
          ascend: 0.7,
        }),
        act("look", {
          target: { type: "site", entity: "ray", site: "face" },
          cue: "seen",
          rise: 0.3,
          hold: 0.6,
          fall: 0.3,
        }),
        act("handOnHeart", { side: "right", approach: 0.4, hold: 0.8, withdraw: 0.4 }),
        act("shrug", SCENE_GESTURES.shrug),
        act("walk", { to: to(-1.5, 2.8) }),
      ]),
      person("quy", "f1", -0.5, 0.5, 0, [
        act("checkPhone", {
          approach: 0.45,
          hold: 1,
          recover: 0.45,
          hand: "right",
          head: 18,
          target: SCENE_GESTURES.phoneRead,
        }),
        act("stand", { hold: 0.6 }),
        act(
          "flinch",
          { ...SCENE_GESTURES.flinch, intensity: 0.4 },
          { sync: { of: "fr-bang", event: "start", offset: 0.1 } },
        ),
        act("braceForImpact", BRACE_IMPACT),
        act("look", {
          target: { type: "site", entity: "ray", site: "face" },
          cue: "seen",
          rise: 0.3,
          hold: 0.6,
          fall: 0.3,
        }),
        act("touch", {
          approach: 0.35,
          hold: 0.8,
          withdraw: 0.35,
          hands: [
            {
              side: "right",
              surface: "palm",
              target: { type: "site", site: "mouth" },
            },
          ],
        }),
        act("shakeHead", SCENE_GESTURES.shakeHead),
        act("walk", { to: to(-0.5, 3) }),
      ]),
      person("ray", "m1", 0.5, 0, 0, [
        act("checkWatch", SCENE_GESTURES.watch),
        act("stand", { hold: 3 }),
        act(
          "lieDown",
          { kind: "prone", from: "standing", kneel: 1.2, stage: 1.2, hold: 1 },
          { sync: { of: "fr-bang", event: "start", offset: 0.15 } },
        ),
        act("getUp", {
          lead: "right",
          route: [
            {
              stage: "quadruped",
              seconds: 1,
              posture: { trunk: { pitch: 85 }, both: { hip: 90, knee: 90 } },
            },
            {
              stage: "halfKneel",
              seconds: 1,
              posture: { left: { hip: 90, knee: 90 }, right: { knee: 90 } },
            },
            { stage: "stood", seconds: 1, posture: { trunk: { pitch: 0 } } },
          ],
        }),
        act("shrug", SCENE_GESTURES.shrug),
        act("walk", { to: to(0.5, 2) }),
      ]),
      person("sue", "f2", 1.5, 0.5, 0, [
        act("walk", { to: to(1.5, 1.8) }),
        act("stand", { hold: 3 }),
        act(
          "balanceRecovery",
          STUMBLE_BACK,
          { sync: { of: "fr-bang", event: "start", offset: 0.1 } },
        ),
        act("kneelBriefly", SCENE_GESTURES.oneKnee),
        act("look", {
          target: { type: "site", entity: "ray", site: "face" },
          cue: "seen",
          rise: 0.3,
          hold: 0.6,
          fall: 0.3,
        }),
        act("walk", { to: to(1.5, 3.5) }),
      ]),
    ],
  ),
  scene(
    {
      id: "farewell",
      title: "Farewell at the station",
      summary:
        "Three people part: kisses on the cheek and the forehead, a fist bump and a pinky promise, a pat on one shoulder and a comforting hand on the other, a hand on the heart, a blown kiss, and one trudges away.",
      setting: "everyday",
      roles: { tia: "traveller", uli: "friend", val: "friend" },
      needs: [],
    },
    "farewell",
    [
      person("tia", "f1", 0, 0, 0, [
        act("cheekKiss", {
          partner: "val",
          cheek: "left",
          ...FAREWELL_KISS,
        }),

        // Roll toward the right shoulder to lift the offered left cheek away
        // from the neck, then lower the gaze for the forehead kiss.
        // The planted stance holds each offered surface still.
        act(
          "stand",
          { hold: OFFER_CHEEK_SECONDS + OFFER_REST_SECONDS, sway: 0 },
          {
            over: [
              act(
                "headTilt",
                { degrees: 20, duration: OFFER_CHEEK_SECONDS },
                { anchor: "farewell-cheek" },
              ),
            ],
          },
        ),
        act(
          "stand",
          { hold: OFFER_FOREHEAD.rise + OFFER_FOREHEAD.hold + OFFER_FOREHEAD.fall + OFFER_REST_SECONDS, sway: 0 },
          {
            over: [
              act(
                "look",
                {
                  target: {
                    // Ahead and lower than the eyes, on a body of any size.
                    type: "proportional",
                    of: { type: "root" },
                    axes: "of",
                    y: { shares: { eyeHeight: 0.8 } },
                    z: { shares: { upperArm: 1, forearm: 1.4 } },
                  },
                  recruit: "head",
                  ...OFFER_FOREHEAD,
                },
                { anchor: "farewell-forehead" },
              ),
            ],
          },
        ),

        // Make room for both forearms before the two separate hand meetings.
        act("walk", {
          to: to(0, -0.595),
          face: 0,
          facing: { type: "yaw", yaw: 0 },
          pace: AutoMovieMotionHumanPace.SLOW,
          armSwing: 0,
        }),
        act("stand", { hold: 0.5, sway: 0 }, { anchor: "farewell-apart" }),
        act(
          "fistBump",
          {
            approach: 0.4,
            hold: 0.3,
            withdraw: 0.4,
            participants: FAREWELL_FIST,
            role: "initiator",
            width: 0.08,
          },
          { anchor: "farewell-fist-tia" },
        ),
        act(
          "pinkyPromise",
          {
            approach: 0.4,
            hold: 0.3,
            withdraw: 0.4,
            participants: FAREWELL_PINKY,
            role: "initiator",
            seal: FAREWELL_SEAL,
          },
          { anchor: "farewell-pinky-tia" },
        ),
        act("blownKiss", { side: "right", approach: 0.35, hold: 0.4 }),
        act("blownKissSend", {
          side: "right",
          approach: 0.35,
          hold: 0.4,
          withdraw: 0.35,
          to: {
            type: "proportional",
            of: { type: "site", site: "mouth" },
            axes: "heading",
            z: { shares: { forearm: 1.1 } },
          },
        }),
        // Continue down the platform through both shoulder contacts.
        act("trudge", { to: to(0, -5), ...TRUDGE }),
      ]),
      // Leave 0.615 m for the kisses and 1.21 m for the hand meetings.
      person("val", "f2", 0, 0.615, 175, [
        act(
          "cheekKiss",
          {
            partner: "tia",
            cheek: "left",
            ...FAREWELL_KISS,
          },
          { sync: { of: "farewell-cheek", event: "stroke" } },
        ),
        act(
          "foreheadKiss",
          {
            partner: "tia",
            ...FAREWELL_KISS,
          },
          { sync: { of: "farewell-forehead", event: "settled", offset: KISS_BEAT_SECONDS } },
        ),
        // Read Tia's new position after her step back has settled.
        act(
          "fistBump",
          {
            approach: 0.4,
            hold: 0.3,
            withdraw: 0.4,
            participants: FAREWELL_FIST,
            role: "responder",
            width: 0.08,
          },
          {
            anchor: "farewell-fist-val",
            sync: { of: "farewell-apart", event: "end" },
          },
        ),
        act(
          "pinkyPromise",
          {
            approach: 0.4,
            hold: 0.3,
            withdraw: 0.4,
            participants: FAREWELL_PINKY,
            role: "responder",
            seal: FAREWELL_SEAL,
          },
          { anchor: "farewell-pinky-val" },
        ),
        act(
          "handOnHeart",
          { side: "right", approach: 0.4, hold: 0.8, withdraw: 0.4 },
          { anchor: "farewell-heart" },
        ),
      ]),
      // Stand directly behind Val along her heading. Both palms can approach
      // their own side without reaching diagonally across her back.
      person("uli", "m1", -0.046, 1.145, 175, [
        // Val's right hand crosses the left shoulder area on its way down.
        // Wait for it to clear. Each hand reaches the nearest point on its
        // own shoulder patch from the planted stance, including swapped casts.
        act(
          "shoulderPat",
          {
            approach: 0.4,
            hold: 0.8,
            withdraw: 0.4,
            count: 2,
            side: "left",
            target: {
              type: "surfacePatch",
              of: { type: "site", entity: "val", site: "shoulderLeft" },
              placement: {
                type: "nearest",
                radius: 0.025,
                toward: { type: "site", site: "shoulderLeft" },
              },
            },
            away: {
              type: "proportional",
              of: { type: "site", entity: "val", site: "shoulderLeft" },
              axes: "of",
              y: { shares: { handBreadth: 1 } },
            },
          },
          { sync: { of: "farewell-heart", event: "end", offset: 0.1 } },
        ),
        act("comfort", {
          approach: 0.4,
          hold: 1,
          withdraw: 0.4,
          side: "right",
          target: {
            type: "surfacePatch",
            of: { type: "site", entity: "val", site: "shoulderRight" },
            placement: {
              type: "nearest",
              radius: 0.025,
              toward: { type: "site", site: "shoulderRight" },
            },
          },
        }),
      ]),
    ],
  ),
  scene(
    {
      id: "charades",
      title: "Charades",
      summary:
        "Three friends talk with their hands only: thumbs up, counting to three and air quotes; I don't know, a facepalm, okay and a victory sign; come here, halt, hush, a finger snap and hands up.",
      setting: "everyday",
      roles: { wes: "friend", xan: "friend", yui: "friend" },
      needs: [],
    },
    "charades",
    [
      person("wes", "m1", 0, 0, 30, [
        act("gestureThumbsUp", SCENE_GESTURES.sign),
        act("enumerate", SCENE_GESTURES.enumerate),
        act("gestureAirQuotes", SCENE_GESTURES.airQuotes),
      ]),
      person("xan", "f1", 1.1, 0.4, 270, [
        act("shrug", SCENE_GESTURES.shrug),
        act("touch", {
          approach: 0.35,
          hold: 0.8,
          withdraw: 0.35,
          hands: [
            {
              side: "right",
              surface: "palm",
              target: { type: "site", site: "forehead" },
            },
          ],
        }),
        act("gestureOkSign", SCENE_GESTURES.sign),
        act("gestureVictorySign", SCENE_GESTURES.victorySign),
      ]),
      person("yui", "m2", 0.4, 1.1, 200, [
        act("beckon", SCENE_GESTURES.beckon),
        act("stopPalm", SCENE_GESTURES.stopPalm),
        act("gesture", HUSH),
        act("snapFingers", SCENE_GESTURES.snapFingers),
        act("cheer", SCENE_GESTURES.cheer),
      ]),
    ],
  ),
];
