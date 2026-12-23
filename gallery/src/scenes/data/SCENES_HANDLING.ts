import type { AutoMovieHumanSide, IAutoMovieMotionFrameTarget } from "@automovie/interface";
import { AutoMovieMotionHumanFrame, AutoMovieMotionHumanPace } from "@automovie/motions";

import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";
import { TAKE_OFF } from "./TAKE_OFF";
import { SCENE_GESTURES } from "./SCENE_GESTURES";

const { act, counter, object, person, scene, to }: typeof SceneBuild =
  SceneBuild;

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;

function world(x: number, y: number, z: number): IAutoMovieMotionFrameTarget {
  return { type: "world", transform: { position: { x, y, z }, rotation: IDENTITY } };
}

function lookAt(x: number, y: number, z: number, hold = 0.4) {
  return { target: world(x, y, z), rise: 0.3, hold, fall: 0.3 };
}

function pressButton(entity: string, side: AutoMovieHumanSide = "right") {
  return {
    type: "drive" as const,
    target: { type: "site" as const, entity, site: "press" },
    effector: { type: "hand" as const, side, surface: "indexTip" as const },
    mechanism: { type: "press" as const, travel: BUTTON_TRAVEL },
    reach: 0.35,
    stroke: 0.15,
    relax: 0.35,
  };
}

function overarmSwing(side: AutoMovieHumanSide) {
  const sign = side === "left" ? 1 : -1;
  return {
    start: "start",
    point: {
      type: "proportional" as const,
      of: { type: "site" as const, site: side === "left" ? "shoulderLeft" : "shoulderRight" },
      axes: "heading" as const,
      x: { metres: sign * 0.08 },
      y: { shares: { forearm: 0.85 } },
      z: { shares: { forearm: 0.7 } },
    },
    follow: { metres: 0.3 },
    end: "end",
  };
}

const OVERARM_APPROACH = [
  { name: "deliver", length: 0.45, fixed: true, event: false },
] as const;

const SHOULDER_ORBIT = {
  enter: {
    duration: 0.35,
    angles: { leftShoulder: [0, 10, 0] as const, rightShoulder: [0, 10, 0] as const },
  },
  peak: {
    duration: 0.35,
    angles: { leftShoulder: [0, -8, 0] as const, rightShoulder: [0, -8, 0] as const },
  },
  leave: {
    duration: 0.4,
    peak: 0.2,
    angles: { leftShoulder: [0, 6, 0] as const, rightShoulder: [0, 6, 0] as const },
  },
};

/** The lower end of the call button's travel band, in metres. */
const BUTTON_TRAVEL: number = 0.001;

/** Mount the wall controls at the lower end of the switch mounting band. */
const CONTROL_HEIGHT: number = 1.065;

/**
 * A control's own travel, metres: the upper end of the call button's band. The
 * button stays where a press leaves it, so a control pressed twice by
 * `BUTTON_TRAVEL` needs room for both presses.
 */
const CONTROL_TRAVEL: number = 0.003;

/**
 * A standing reception desk's top, metres: the bar counter's 42 in, which
 * brings a standing typist's home row to the elbows (ANSI/HFES 100-2007).
 */
const RECEPTION_TOP: number = 1.067;

/**
 * A world point, as a look's or a touch's target.
 *
 * @param x To the left of a person facing +Z.
 * @param y Height.
 * @param z Forward.
 * @returns The target.
 */
function point(x: number, y: number, z: number): SceneBuild.PointTarget {
  return {
    kind: "point",
    at: { x, y, z },
    frame: "world",
  };
}

/** Everyday handling with reachable supports, controls, grips and receptacles. */
export const SCENES_HANDLING: readonly IScene[] = [
  scene(
    {
      id: "low-table-scramble",
      title: "Low table scramble",
      summary:
        "An athlete scrambles onto a low table, pumps a fist and jumps down the far side.",
      setting: "gym",
      roles: { ath: "athlete" },
      needs: [],
      view: "side",
    },
    "low-table-scramble",
    [
      person("ath", "m1", 0, -3, 0, [
        act("selfAction", {
          kind: "shoulderRoll",
          approach: 0.25,
          settle: 0.2,
          recover: 0.25,
          orbits: [SHOULDER_ORBIT],
        }),
        act("run", { to: to(0, 0.04), pace: AutoMovieMotionHumanPace.JOG, face: 0 }),
        act("scramble", {
          on: { kind: "prop", subject: "table", point: "front" },
          durations: [0.6, 0.3, 0.5, 0.6, 0.3, 0.5, 0.4, 0.4],
          lift: 0.12,
          insets: { palms: 0.7, knee: 0.25, feet: 0.15 },
        }),
        act("fistPump", { ...SCENE_GESTURES.fistPump, repeat: { ...SCENE_GESTURES.fistPump.repeat, count: 2 } }),
        // Off the table to the floor 1.7 m on, at `TAKE_OFF`'s timing; the
        // 0.25 m apex is the scene's choice.
        act("aerialJump", {
          apex: 0.25,
          push: TAKE_OFF.push,
          to: {
            type: "world",
            transform: {
              position: { x: 0, y: 0, z: 1.7 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          },
        }),
        act("land", { recover: TAKE_OFF.recover }),
        act("cheer", SCENE_GESTURES.cheer),
      ]),
    ],
    [{ ...object("table", "createTable", "coffee", 0, 0.65, 180, 0, { height: 0.425, mass: 14 }), fixed: true }],
  ),
  scene(
    {
      id: "typing-at-the-counter",
      title: "Typing at the counter",
      summary:
        "A receptionist types a guest's check-in, looking up to nod between entries.",
      setting: "work",
      roles: { rec: "receptionist" },
      needs: [],
    },
    "typing-at-the-counter",
    [
      person("rec", "f1", 0, 0, 0, [
        act("typeText", { keyboard: "keyboard", text: "good morning" }),
        act("look", lookAt(0.3, 1.6, 1.6, 0.4)),
        act("nod", { ...SCENE_GESTURES.nod, count: 1 }),
        act("typeText", { keyboard: "keyboard", text: "checking in mr lee" }),
        act("look", lookAt(0.3, 1.6, 1.6, 0.25)),
        act("nod", { ...SCENE_GESTURES.nod, count: 1 }),
        act("typeText", { keyboard: "keyboard", text: "room twelve" }),
        act("gestureOkSign", SCENE_GESTURES.sign),
      ]),
    ],
    [
      // A bar counter's top is about 0.3 m deeper than a kitchen counter's, so
      // its centre stands half that further off to keep its front edge
      // where it was before the receptionist.
      object("counter", "createTable", "bar", 0, 0.68, 180, 0, { length: 1.8, mass: 79 }),

      // The keyboard's front faces local +Z; turning it toward the
      // receptionist makes its home-row layout face the approaching hands.
      object(
        "keyboard",
        "createDesktopKeyboard",
        undefined,
        0,
        0.36,
        180,
        RECEPTION_TOP,
        { margin: 0.01 },
      ),
    ],
  ),
  scene(
    {
      id: "changing-a-mug-grip",
      title: "Changing a mug's grip",
      summary:
        "A guest shifts her mug from handle to body, looks out a window and shifts it back.",
      setting: "everyday",
      roles: { gst: "guest" },
      needs: [],
    },
    "changing-a-mug-grip",
    [
      person("gst", "f1", 0, 0, 0, [
        act("pickUp", { prop: "mug", handle: "handle", hand: "right", lift: 0.08, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),

        // Both grips belong to the real mug. The shift takes the body's
        // round grip after pickUp has established the handle hold, over the
        // scene's 0.6 s: no measured time for an in-hand regrasp exists.
        act("regrasp", {
          prop: "mug",
          side: "right",
          move: {
            type: "shift",
            site: { type: "site", entity: "mug", site: "body" },
          },
          duration: 0.6,
        }),
        act("look", lookAt(-0.18, 1.05, 0.3, 0.4)),
        act("walk", { to: to(1.2, -0.6), face: 90 }),
        act("look", lookAt(2.6, 1.6, -0.6, 0.5)),
        act("rest", { left: "hip", hold: 0.8, approach: 0.35 }),
        act("nod", { ...SCENE_GESTURES.nod, count: 1 }),
        act("walk", { to: to(0, 0), face: 0 }),
        act("regrasp", {
          prop: "mug",
          side: "right",
          move: {
            type: "shift",
            site: { type: "site", entity: "mug", site: "handle" },
          },
          duration: 0.6,
        }),
        act("wave", { ...SCENE_GESTURES.wave, sides: ["left"], repeat: { ...SCENE_GESTURES.wave.repeat, count: 1 } }),
      ]),
    ],
    counter("counter", "mug", "createDrinkware", "mug", 0, 0, {
      wall: 0.004, handleLoop: 0.052, handleOpening: 0.03, handleDiameter: 0.012, mass: 0.31,
    }),
  ),
  scene(
    {
      id: "entry-gate",
      title: "At the entry gate",
      summary:
        "An attendant presses the entry button twice, using a stop signal and a beckon between presses.",
      setting: "everyday",
      roles: { attendant: "attendant" },
      needs: [],
    },
    "entry-gate",
    [
      person("attendant", "f1", 0, 0, 0, [
        act("look", lookAt(1.4, 1.6, 2.5, 0.4)),
        act("beckon", { ...SCENE_GESTURES.beckon, side: "left" }),
        act("operate", pressButton("control")),
        act(
          "gesture",
          { ...SCENE_GESTURES.point, target: AutoMovieMotionHumanFrame.of({ target: point(1, 1, 0.35) }), side: "left" },
        ),
        act("nod", { ...SCENE_GESTURES.nod, count: 1 }),
        act("stopPalm", { ...SCENE_GESTURES.stopPalm, side: "left", hold: 0.4 }),
        act("beckon", { ...SCENE_GESTURES.beckon, side: "left" }),
        act("operate", pressButton("control")),
        act("wave", { ...SCENE_GESTURES.wave, sides: ["left"], repeat: { ...SCENE_GESTURES.wave.repeat, count: 1 } }),
      ]),
    ],
    [
      object("control", "createSwitch", "button", 0, 0.35, 180, 0, {
        height: CONTROL_HEIGHT,
        travel: CONTROL_TRAVEL,
        size: 0.025,
        width: 0.025,
        mass: 0.075,
      }),
      object("turnstile", "createGate", "turnstile", 1, 0.35, 0, 0, { mass: 60 }),
    ],
  ),
  scene(
    {
      id: "drop-test",
      title: "Photographing a drop test",
      summary:
        "One student counts down and drops a remote; the other fires the shutter as it falls.",
      setting: "everyday",
      roles: { photographer: "photographer", partner: "partner" },
      needs: [],
    },
    "drop-test",
    [
      // The partner leads: the shutter press is synced onto her hand
      // opening, so the remote is falling as the shutter fires. It is
      // dropped late in the take, since a fallen prop is swept against the
      // cast until the film ends.
      person("partner", "f1", 0, 2, 0, [
        act("look", lookAt(-0.18, 1.05, 2.3, 0.4)),
        act("nod", { ...SCENE_GESTURES.nod, count: 1 }),
        act("pickUp", { prop: "sample", handle: "grip", hand: "right", lift: 0.08, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
        act("look", lookAt(-0.18, 1.05, 2.3, 0.4)),
        act("wave", { ...SCENE_GESTURES.wave, sides: ["left"], repeat: { ...SCENE_GESTURES.wave.repeat, count: 1 } }),
        act("gestureThumbsUp", { ...SCENE_GESTURES.sign, sides: ["left"] }),
        act("enumerate", { ...SCENE_GESTURES.enumerate, side: "left" }),
        act(
          "stand",
          { hold: 0.8 },
          {
            over: [
              act(
                "release",
                { prop: "sample", hand: "right", before: 0.2, after: 0.3 },
                { anchor: "dt-drop" },
              ),
            ],
          },
        ),
        // The fallen remote lies close by her right hand, so she looks at its
        // inboard end, within the look's 60 degree turn from that near.
        act("look", lookAt(-0.11, 0.91, 2.3, 0.4)),
        act("nod", { ...SCENE_GESTURES.nod, count: 1 }),
      ]),
      person("photographer", "m1", 0, 0, 0, [
        act("look", lookAt(0, 1.1, 2.3, 0.6)),
        act("gestureThumbsUp", SCENE_GESTURES.sign),

        // A test exposure before the drop.
        act("operate", pressButton("shutter")),
        act("look", lookAt(-0.18, 1, 0.3, 0.4)),
        act("gestureOkSign", SCENE_GESTURES.sign),
        act("nod", { ...SCENE_GESTURES.nod, count: 1 }),
        act("look", lookAt(0, 1.1, 2.3, 0.4)),

        // The wait ends about as the synced press begins: the chain goes on
        // from the wait's own end, so a longer wait would leave him idle.
        act("stand", { hold: 1.8 }),
        act(
          "operate",
          pressButton("shutter"),
          {
            sync: {
              of: "dt-drop",
              event: "open",
              offset: 0.08,
              align: "stroke",
            },
          },
        ),
        act("gestureVictorySign", SCENE_GESTURES.victorySign),
      ]),
    ],
    [
      ...counter("camera-counter", "camera", "createCamera", undefined, 0, 0),
      object("shutter", "createSwitch", "button", 0, 0.35, 180, 0, {
        height: CONTROL_HEIGHT,
        travel: CONTROL_TRAVEL,
        size: 0.025,
        width: 0.025,
        mass: 0.075,
      }),
      ...counter("sample-counter", "sample", "createRemote", undefined, 0, 2),
    ],
  ),
  scene(
    {
      id: "sorting-recycling",
      title: "Sorting recycling",
      summary:
        "A volunteer tosses two bottles from a counter into a basket, one with each hand.",
      setting: "everyday",
      roles: { volunteer: "volunteer" },
      needs: [],
    },
    "sorting-recycling",
    [
      person("volunteer", "f1", 0, 0, 0, [
        act("pickUp", { prop: "bottle", handle: "body", hand: "right", lift: 0.08, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
        act("throwObject", {
          prop: "bottle",
          side: "right",
          aim: {
            type: "angle",
            target: { type: "site", entity: "basket", site: "inside" },
            elevation: 32,
          },
          swing: overarmSwing("right"),
          approach: OVERARM_APPROACH,
          recover: 0.4,
        }),
        act("pickUp", { prop: "bottle2", handle: "body", hand: "left", lift: 0.08, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("left") }),
        act("throwObject", {
          prop: "bottle2",
          side: "left",
          aim: {
            type: "angle",
            target: { type: "site", entity: "basket", site: "inside" },
            elevation: 32,
          },
          swing: overarmSwing("left"),
          approach: OVERARM_APPROACH,
          recover: 0.4,
        }),
        act("fistPump", { ...SCENE_GESTURES.fistPump, repeat: { ...SCENE_GESTURES.fistPump.repeat, count: 1 } }),
      ]),
    ],
    [
      ...counter("counter", "bottle", "createDrinkware", "waterBottle", 0, 0, {
        diameter: 0.07, height: 0.22, neckDiameter: 0.03, neckHeight: 0.035, wall: 0.002, mass: 0.04,
      }),
      object(
        "bottle2",
        "createDrinkware",
        "waterBottle",
        0.18,
        0.3,
        0,
        SceneBuild.COUNTER_TOP,
        { diameter: 0.07, height: 0.22, neckDiameter: 0.03, neckHeight: 0.035, wall: 0.002, mass: 0.04 },
      ),
      object("basket", "createCarryBasket", undefined, 0, 1, 0, 0, {
        mass: 0.8,
        wall: 0.006,
        grip: 0.02,
        clearance: 0.06,
      }),
    ],
  ),
];
