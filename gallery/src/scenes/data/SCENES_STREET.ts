import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanRun,
  IAutoMovieMotionHumanWalkParams,
  IAutoMovieMotionManner,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanPace as Pace,
  AutoMovieMotionHumanReach,
  type AutoMovieMotionHumanExpression,
  type AutoMovieMotionHumanReaction,
} from "@automovie/motions";

import type { IScene } from "../structures/IScene";
import { HUSH } from "./HUSH";
import { SceneBuild } from "./SceneBuild";
import { SCENE_GESTURES } from "./SCENE_GESTURES";

const { act, at, person, scene, to }: typeof SceneBuild = SceneBuild;

/**
 * A floor frame facing +Z, as a crouched walk's arrival.
 *
 * @param x World metres.
 * @param z World metres.
 * @returns The frame.
 */
function floor(x: number, z: number): IAutoMovieMotionFrameTargetWorld {
  return {
    type: "world",
    transform: {
      position: { x, y: 0, z },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
}

/**
 * A limp that spares a sore right leg: the slow walk on shorter steps, the
 * weight taken off the right leg early. How much is the scene's choice, enough
 * to be read across the street and well short of a hop.
 */
const LIMP: Pick<
  IAutoMovieMotionHumanWalkParams,
  "pace" | "stride" | "limp"
> = { pace: Pace.SLOW, stride: 0.85, limp: { side: "right", share: 0.15 } };

/** A sad walk: slow, small and bound, the motion manner's `sad` preset. */
const SAD: IAutoMovieMotionManner = {
  effort: { weight: -0.3, time: -0.6, flow: 0.7 },
  pace: 0.85,
  intensity: 0.7,
};

/** A proud walk: large, free and unhurried, the manner's `proud` preset. */
const PROUD: IAutoMovieMotionManner = {
  effort: { weight: 0.5, space: 0.5, flow: -0.6 },
  pace: 0.95,
};

/**
 * Quick time, a normal walk of about 120 steps a minute on steps near the
 * regulation's 30 inches, the arms swung 17 degrees each way against the walk's
 * 15 and half a walk's step-to-step unevenness kept (US Army TC 3-21.5).
 */
const MARCH: Pick<
  IAutoMovieMotionHumanWalkParams,
  "pace" | "armSwing" | "unevenness"
> = { pace: Pace.NORMAL, armSwing: 17 / 15, unevenness: 0.5 };

/**
 * Double time, 180 steps a minute on the same 30-inch step: a jog, about 2.3
 * m/s at 165 steps a minute, on steps 0.91 of its own (TC 3-21.5).
 */
const DOUBLE_TIME: Pick<
  IAutoMovieMotionHumanRun.IParams,
  "pace" | "stride"
> = { pace: Pace.JOG, stride: 0.91 };

const STROLL = { stride: 1.05, armSwing: 0.8 } as const;
const HURRY = { stride: 1.1, armSwing: 1.2 } as const;
const TRUDGE = { stride: 0.8, armSwing: 0.5 } as const;
const SWAGGER = { elbows: 15, armSwing: 1.35 } as const;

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

const ONE_KNEE = {
  kind: "one",
  knee: "right",
  step: 0.5,
  lower: 0.5,
  settle: 0.5,
  hold: 1,
  posture: { left: { hip: 90, knee: 90 }, right: { knee: 90 } },
} as const;

/** A right-hand salute at the right temple with the upper arm held level. */
const SALUTE: IAutoMovieMotionHumanGesture.IStroke = {
  clock: {
    phases: [
      { name: "prepare", length: 0.35, fixed: true, event: false },
      { name: "strokeStart", length: 0, fixed: true },
      { name: "strokeEnd", length: 1, still: true, fixed: true },
      { name: "retract", length: 0.35, fixed: true },
    ],
  },
  operations: [
    AutoMovieMotionHumanReach.arm<IAutoMovieMotionHumanGesture.Instant>({
      side: "right",
      shape: "flat",
      elbow: { type: "level" },
      back: "end",
      stages: [
        {
          type: "goal",
          start: "strokeStart",
          end: "retract",
          touch: true,
          goal: {
            effector: { type: "hand", side: "right", surface: "indexTip" },
            target: { type: "site", site: "templeRight" },
            align: "contact",
            track: "live",
          },
        },
      ],
    }),
  ],
};

/**
 * A point at eye height on the street, as a shop window a passer-by looks at.
 *
 * @param x World metres.
 * @param z World metres.
 * @returns The target frame.
 */
function shop(x: number, z: number): IAutoMovieMotionFrameTargetWorld {
  return {
    type: "world",
    transform: {
      position: { x, y: 1.6, z },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    },
  };
}

/** The street scenes of gaits, pursuits and drill. */
export const SCENES_STREET: readonly IScene[] = [
  scene(
    {
      id: "street-corner",
      title: "Street corner",
      summary:
        "Eight passers-by cross a corner, each with their own gait and business.",
      setting: "street",
      roles: {
        a: "stroller",
        b: "in a hurry",
        c: "jogger",
        d: "limping",
        e: "swaggering",
        f: "proud",
        g: "sad",
        h: "reading",
      },
      needs: [],
      view: "top",
      featured: 6,
    },
    "street",
    [
      person("a", "f1", -4, -2, 90, [
        act("stroll", { to: to(-1, -2), ...STROLL }),
        act("look", {
          recruit: "trunk",
          cue: "seen",
          target: shop(-0.5, -3.5),
          rise: 0.35,
          hold: 0.8,
          fall: 0.35,
        }),
        act("checkWatch", {
          approach: 0.45,
          hold: 0.8,
          recover: 0.45,
          target: WATCH_FRAME,
        }),
        act("stroll", { to: to(4, -2), ...STROLL }),
      ]),
      person("b", "m1", 4, -1, 270, [
        act("hurry", { to: to(1.5, -1), ...HURRY }),
        act("checkWatch", {
          approach: 0.45,
          hold: 0.8,
          recover: 0.45,
          target: WATCH_FRAME,
        }),
        act("hurry", { to: to(-3, -1), ...HURRY }),
        act("raiseHand", { ...SCENE_GESTURES.raiseHand, hold: 1.5 }),
        act("hurry", { to: to(-5, -1), ...HURRY }),
      ]),
      person("c", "m2", -4, 0, 90, [
        act("jog", { to: to(3, 0) }),
        act("checkWatch", {
          approach: 0.45,
          hold: 0.8,
          recover: 0.45,
          target: WATCH_FRAME,
        }),
        act("selfAction", {
          kind: "neckRoll",
          approach: 0.4,
          settle: 0.15,
          recover: 0.4,
          orbits: [NECK_ORBIT],
        }),
        act("jog", { to: to(-4, 0) }),
      ]),
      person("d", "f2", 4, 1, 270, [
        act("walk", { to: to(1.5, 1), ...LIMP }),
        act("flinch", { ...FLINCH_POSE, intensity: 0.4 }),
        act("rest", { left: "hip", right: "hip", hold: 1.5, approach: 0.35 }),
        act("walk", { to: to(-2, 1), ...LIMP }),
        act("kneelBriefly", ONE_KNEE),
        act("flinch", { ...FLINCH_POSE, intensity: 0.4 }),
      ]),
      person("e", "m1", -4, 2, 90, [
        act("swagger", { to: to(-0.5, 2), ...SWAGGER }),
        act("chinLift", SCENE_GESTURES.chinLift),
        act("rest", { left: "pocket", right: "pocket", hold: 1.5, approach: 0.35 }),
        act("swagger", { to: to(4, 2), ...SWAGGER }),
        act("look", {
          recruit: "trunk",
          cue: "seen",
          target: { type: "site", entity: "f", site: "face" },
          rise: 0.35,
          hold: 0.6,
          fall: 0.35,
        }),
        act("wave", { ...SCENE_GESTURES.wave, repeat: { ...SCENE_GESTURES.wave.repeat, count: 3 } }),
      ]),
      person("f", "f1", 3, 3, 270, [
        act("walk", { to: to(0.5, 3), manner: PROUD }),
        act("squareShoulders", SCENE_GESTURES.squareShoulders),
        act("nod", SCENE_GESTURES.nod),
        act("walk", { to: to(-3.5, 3), manner: PROUD }),
        act("look", {
          recruit: "trunk",
          cue: "seen",
          target: { type: "site", entity: "e", site: "face" },
          rise: 0.35,
          hold: 0.6,
          fall: 0.35,
        }),
        act("wave", { ...SCENE_GESTURES.wave, repeat: { ...SCENE_GESTURES.wave.repeat, count: 2 } }),
        act("rest", { left: "hip", right: "hip", hold: 1.5, approach: 0.35 }),
      ]),
      person("g", "m2", -3, 4, 90, [
        act("walk", { to: to(-0.5, 4), manner: SAD }),
        act("rubEyes", {
          approach: 0.45,
          hold: 0.3,
          recover: 0.45,
          hand: "right",
          subject: "g",
          strokes: 2,
          strokeSeconds: 0.7,
          to: {
            type: "proportional",
            of: { type: "site", site: "noseBridge" },
            axes: "heading",
            x: { metres: -0.025 },
          },
        }),
        act("trudge", { to: to(2.5, 4), ...TRUDGE }),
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
        act("shakeHead", SCENE_GESTURES.shakeHead),
      ]),
      person("h", "f2", 2, -3, 300, [
        act(
          "walk",
          { to: to(-0.5, -3.3), manner: { pace: 2 / 3 } },
          {
            over: [
              act("checkPhone", {
                approach: 0.45,
                hold: 2,
                recover: 0.45,
                hand: "right",
                head: 18,
                target: PHONE_FRAME,
              }),
            ],
          },
        ),
        act("handToFace", {
          approach: 0.45,
          hold: 2,
          recover: 0.45,
          hand: "right",
          region: "earRight",
          contact: "phone",
          arrival: "atEar",
          strokeSeconds: 0,
        }),
        act(
          "walk",
          { to: to(-4.5, -3.6) },
          {
            over: [
              act("handToFace", {
                approach: 0.45,
                hold: 1.5,
                recover: 0.45,
                hand: "right",
                region: "earRight",
                contact: "phone",
                arrival: "atEar",
                strokeSeconds: 0,
              }),
            ],
          },
        ),
        act("checkPhone", {
          approach: 0.45,
          hold: 1.5,
          recover: 0.45,
          hand: "right",
          head: 18,
          target: PHONE_FRAME,
        }),
      ]),
    ],
  ),
  scene(
    {
      id: "pursuit",
      title: "Pursuit",
      summary:
        "A man bolts from an officer; a second officer heads him off and he drops to his knees.",
      setting: "street",
      roles: {
        run: "fleeing",
        cop: "chasing",
        cut: "intercepting",
        tag: "following",
        vip: "escorted",
        esc: "escort",
      },
      needs: [],
      view: "top",
    },
    "pursuit",
    [
      person("run", "m1", 0, -1, 0, [
        act(
          "walk",
          { to: to(0, 0.5), manner: { pace: 2 / 3 } },
          {
            over: [
              act("checkPhone", {
                approach: 0.45,
                hold: 1.5,
                recover: 0.45,
                hand: "right",
                head: 18,
                target: PHONE_FRAME,
              }),
            ],
          },
        ),
        act(
          "look",
          {
            recruit: "trunk",
            cue: "seen",
            target: { type: "site", entity: "cop", site: "face" },
            rise: 0.35,
            hold: 0.6,
            fall: 0.35,
          },
          { anchor: "spotted" },
        ),
        // Seven metres straight away from the officer, who stands behind him.
        act("run", { to: to(0, 7.5), pace: Pace.RUN }, { anchor: "bolt" }),
        act("flinch", { ...FLINCH_POSE, intensity: 1 }),
        act("cheer", { ...SCENE_GESTURES.cheer, hold: 1 }),
        act("kneel", {
          kind: "both",
          knee: "right",
          step: 0.5,
          lower: 0.5,
          settle: 0.5,
          hold: 1,
          rise: false,
          posture: "entered",
        }),
      ]),
      person("cop", "m2", 0, -4, 0, [
        act("walk", { to: to(0, -2) }),
        act(
          "gesture",
          { ...SCENE_GESTURES.point, target: AutoMovieMotionHumanFrame.of({ target: at("run", "upperBack") }) },
        ),
        act("stopPalm", { ...SCENE_GESTURES.stopPalm, hold: 0.5 }, { sync: { of: "spotted", event: "end" } }),
        act("sprint", { to: to(-0.3, 6.95) }),
        act("touch", {
          approach: 0.35,
          hold: 0.6,
          withdraw: 0.35,
          hands: [
            {
              side: "left",
              surface: "palm",
              target: { type: "site", entity: "run", site: "upperArmRight" },
            },
          ],
        }),
        act(
          "gesture",
          { ...SCENE_GESTURES.point, side: "left", target: AutoMovieMotionHumanFrame.of({ target: at("run", "upperBack") }) },
        ),
        act("nod", SCENE_GESTURES.nod),
      ]),
      person("cut", "f1", 3.5, 3, 270, [
        act("checkWatch", {
          approach: 0.45,
          hold: 0.8,
          recover: 0.45,
          target: WATCH_FRAME,
        }),
        act("look", {
          recruit: "trunk",
          cue: "seen",
          target: { type: "site", entity: "run", site: "face" },
          rise: 0.35,
          hold: 0.6,
          fall: 0.35,
        }),
        act("flinch", { ...FLINCH_POSE, intensity: 1 }, { sync: { of: "bolt" } }),
        // Heads him off just beyond where his flight ends, facing him.
        act("run", { to: to(0.2, 8.7), pace: Pace.RUN, face: 180 }),
        act("stopPalm", { ...SCENE_GESTURES.stopPalm, hold: 2 }),
        act(
          "gesture",
          { ...SCENE_GESTURES.point, target: AutoMovieMotionHumanFrame.of({ target: at("run", "face") }) },
        ),
        act("rest", { left: "hip", right: "hip", hold: 1.5, approach: 0.35 }),
      ]),
      person("tag", "f2", -2.5, -6, 0, [
        act("stroll", { to: to(-2.5, -3.5), ...STROLL }),
        act("flinch", { ...FLINCH_POSE, intensity: 1 }, { sync: { of: "bolt" } }),
        act("hurry", { to: to(-1.5, 3), ...HURRY }),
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
      ]),
      person("vip", "f1", -3, 1.6, 90, [
        act("stroll", { to: to(-1, 1.6), ...STROLL }),
        act("flinch", { ...FLINCH_POSE, intensity: 1 }, { sync: { of: "bolt" } }),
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
        act("hurry", { to: to(-5, 4.5), ...HURRY }),
        act("look", {
          recruit: "trunk",
          cue: "seen",
          target: { type: "site", entity: "run", site: "face" },
          rise: 0.35,
          hold: 0.6,
          fall: 0.35,
        }),
      ]),
      person("esc", "m1", -3, 1, 90, [
        act("stroll", { to: to(-2, 1), ...STROLL }),
        act("look", {
          recruit: "trunk",
          cue: "seen",
          target: { type: "site", entity: "run", site: "face" },
          rise: 0.35,
          hold: 0.6,
          fall: 0.35,
        }),
        act("escort", { target: at("vip", "upperArmLeft") }),
        act("look", {
          recruit: "trunk",
          cue: "seen",
          target: { type: "site", entity: "cop", site: "face" },
          rise: 0.35,
          hold: 0.6,
          fall: 0.35,
        }),
      ]),
    ],
  ),
  scene(
    {
      id: "sneaking-in",
      title: "Sneaking in",
      summary:
        "Two burglars creep up and take cover; one tiptoes ahead and the other hushes him.",
      setting: "street",
      roles: { ike: "burglar", joy: "burglar" },
      needs: [],
      skill: "novice",
    },
    "sneak",
    [
      person("ike", "m1", -1, -2.5, 0, [
        // A prowl: the pelvis carried 0.12 hip heights low on deeply bent knees.
        act("crouchWalk", {
          target: floor(-1, -0.5),
          pace: Pace.SLOW,
          pelvis: -0.12,
          seconds: 4,
        }),
        act("crouch", {
          depth: { type: "knee", degrees: 145 },
          pitch: 25,
          descend: 0.7,
          hold: 1,
          ascend: 0.7,
        }),
        act("look", {
          recruit: "trunk",
          cue: "seen",
          target: shop(-3, 0.5),
          rise: 0.3,
          hold: 0.4,
          fall: 0.3,
        }),
        act("tiptoe", { to: to(-0.6, 1.2), gait: { heels: 20 } }, { anchor: "ike-in" }),
        act("look", {
          recruit: "trunk",
          cue: "seen",
          target: { type: "site", entity: "joy", site: "face" },
          rise: 0.35,
          hold: 0.6,
          fall: 0.35,
        }),
      ]),
      person("joy", "f2", 1, -2.5, 0, [
        // A sneak: slow short steps, the pelvis 0.05 hip heights low.
        act("crouchWalk", {
          target: floor(0.8, -0.6),
          pace: Pace.SLOW,
          pelvis: -0.05,
          seconds: 4,
        }),
        act("crouch", {
          depth: { type: "knee", degrees: 145 },
          pitch: 25,
          descend: 0.7,
          hold: 1,
          ascend: 0.7,
        }),
        act("look", {
          recruit: "trunk",
          cue: "seen",
          target: shop(3, 1),
          rise: 0.3,
          hold: 0.4,
          fall: 0.3,
        }),
        act(
          "gesture",
          HUSH,
          { sync: { of: "ike-in", offset: 0.5 } },
        ),
        act("beckon", { ...SCENE_GESTURES.beckon, side: "left" }),
      ]),
    ],
  ),
  scene(
    {
      id: "parade",
      title: "Parade",
      summary:
        "Six soldiers march, double-time, halt, stand at parade rest and salute.",
      setting: "troops",
      roles: {
        s1: "soldier",
        s2: "soldier",
        s3: "soldier",
        s4: "soldier",
        s5: "soldier",
        s6: "soldier",
      },
      needs: [],
      view: "side",
    },
    "parade",
    [0, 1, 2, 3, 4, 5].map(
      (i: number): SceneBuild.Performer =>
        person(
          `s${i + 1}`,
          ["m1", "m2", "f1", "f2"][i % 4]!,
          (i % 3) - 1,
          Math.floor(i / 3) * -0.9,
          0,
          [
            act("walk", {
              to: to((i % 3) - 1, 5 + Math.floor(i / 3) * -0.9),
              ...MARCH,
            }),
            act("run", {
              to: to((i % 3) - 1, 7.5 + Math.floor(i / 3) * -0.9),
              ...DOUBLE_TIME,
            }),
            act("walk", {
              to: to((i % 3) - 1, 10 + Math.floor(i / 3) * -0.9),
              ...MARCH,
            }),
            act("stand", { hold: 0.8, sway: 0 }),
            act("rest", {
              left: "claspedBehind",
              right: "claspedBehind",
              hold: 1.5,
              lower: 0.3,
              approach: 0.35,
            }),
            act("stand", { hold: 0.6, sway: 0 }),
            act("gesture", SALUTE),
          ],
        ),
    ),
  ),
];
