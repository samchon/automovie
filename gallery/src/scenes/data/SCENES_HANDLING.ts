import type { AutoMovieHumanSide } from "@automovie/interface";
import { AutoMovieMotionHumanFrame, AutoMovieMotionHumanPace } from "@automovie/motions";

import type { IScene } from "../structures/IScene";
import { prepareTabletop } from "./prepareTabletop";
import { SceneBuild } from "./SceneBuild";
import { TAKE_OFF } from "./TAKE_OFF";
import { SCENE_GESTURES } from "./SCENE_GESTURES";

const { act, counter, object, person, scene, staged, to, world }: typeof SceneBuild =
  SceneBuild;

/** The bottles that are sorted, metres and kilograms. */
const BOTTLE = {
  diameter: 0.07, height: 0.22, neckDiameter: 0.03, neckHeight: 0.035, wall: 0.002, mass: 0.04,
} as const;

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

/** The lower end of the call button's travel band, in metres. */
const BUTTON_TRAVEL: number = 0.001;

/** A round call button on its wall plate, in metres and kilograms. */
const CONTROL = {
  // The lower end of the mounting band.
  height: 1.065,
  // The button stays where a press leaves it, so one that is pressed twice by
  // `BUTTON_TRAVEL` needs room for both presses.
  travel: 0.003,
  size: 0.025, width: 0.025,
  // Neither the face nor the plate is pressed through.
  faceDepth: 0.006, plateDepth: 0.004, margin: 0.015,
  mass: 0.075,
} as const;

/** How far the post of a button rises past the button's middle, metres: past its plate. */
const POST_RISE: number = 0.05;

/**
 * The square concrete post that carries a call button, its front face at the
 * back of the button's plate.
 *
 * @param z The plane of the plate's back; the button faces -Z.
 * @param side The post's width and depth, metres.
 * @param y The height of what the post stands on, metres.
 * @returns The post.
 */
function buttonPost(z: number, side: number, y: number = 0) {
  const height: number = CONTROL.height + POST_RISE - y;
  return {
    ...object("post", "createWall", "low", 0, z + side / 2, 180, y, {
      height, length: side, thickness: side, mass: CONCRETE * side * side * height,
    }),
    fixed: true,
  };
}

/** The density of the material that the wall declares, kilograms per cubic metre. */
const CONCRETE: number = 2400;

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

/** Where the athlete's run to the low table ends, metres along the way. */
const TABLE_RUN_UP: number = 0.04;

/** Everyday handling with reachable supports, controls, grips and receptacles. */
export const SCENES_HANDLING: readonly IScene[] = [
  staged(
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
    { ath: "m1" },
    ({ ath }, compiler) => ({ performers: [
      person("ath", ath.body, 0, -3, 0, [
        act("casualStretch", SCENE_GESTURES.shoulderRoll),
        act("run", { to: to(0, TABLE_RUN_UP), pace: AutoMovieMotionHumanPace.JOG, face: 0 }),
        act("scramble", {
          knee: "right",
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
    // The front edge lies a little over half an arm ahead of where the run ends.
    objects: [{
      ...SceneBuild.before(object("table", "createTable", "coffee", 0, 0, 0, 0, { height: 0.425, mass: 14 }),
        { x: 0, z: TABLE_RUN_UP, yaw: 0, measure: ath.measure }, { distance: 0.56 * SceneBuild.arm(ath.measure) }, compiler),
      fixed: true,
    }] }),
  ),
  staged(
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
    { rec: "f1" },
    ({ rec }, compiler) => {
      // The top of a bar counter, 42 in high, brings a standing typist's home row
      // to the elbows (ANSI/HFES 100-2007).
      const counter = SceneBuild.before(object("counter", "createTable", "bar", 0, 0, 0, 0, { length: 1.8, mass: 79 }),
        { x: 0, z: 0, yaw: 0, measure: rec.measure }, {}, compiler);
      return {
        performers: [
          person("rec", rec.body, 0, 0, 0, [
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
        objects: [
          counter,

          // The keyboard's front faces local +Z; turning it toward the
          // receptionist makes its home-row layout face the approaching hands.
          prepareTabletop(counter, compiler).lay({
            subject: "keyboard", producer: "createDesktopKeyboard", yaw: 180, params: { margin: 0.01 },
          }, 0, 0.15),
        ],
      };
    },
  ),
  staged(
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
    { gst: "f1" },
    ({ gst }, compiler) => ({ performers: [
      person("gst", gst.body, 0, 0, 0, [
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
    objects: counter("counter", { x: 0, z: 0, yaw: 0, measure: gst.measure }, [{
      subject: "mug", producer: "createDrinkware", kind: "mug",
      params: { wall: 0.004, handleLoop: 0.052, handleOpening: 0.03, handleDiameter: 0.012, mass: 0.31 },
    }], compiler) }),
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
      object("control", "createSwitch", "button", 0, 0.35, 180, 0, CONTROL),
      buttonPost(0.35, 0.12),
      object("turnstile", "createGate", "turnstile", 1, 0.35, 0, 0, { mass: 60 }),
    ],
  ),
  staged(
    {
      id: "drop-test",
      title: "Photographing a drop test",
      summary:
        "One student counts down and drops a remote; the other fires the shutter as it falls.",
      setting: "everyday",
      roles: { partner: "partner", photographer: "photographer" },
      needs: [],
    },
    "drop-test",
    { partner: "f1", photographer: "m1" },
    ({ partner, photographer }, compiler) => {
      const [bench, camera] = counter("camera-counter", { x: 0, z: 0, yaw: 0, measure: photographer.measure }, [
        { subject: "camera", producer: "createCamera" },
      ], compiler);
      return { performers: [
      // The partner leads: the shutter press is synced onto her hand
      // opening, so the remote is falling as the shutter fires. It is
      // dropped late in the take, since a fallen prop is swept against the
      // cast until the film ends.
      person("partner", partner.body, 0, 2, 0, [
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
      person("photographer", photographer.body, 0, 0, 0, [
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
    objects: [
      bench!,
      camera!,
      object("shutter", "createSwitch", "button", 0, 0.35, 180, 0, CONTROL),
      // It stands on the counter, as the camera does.
      buttonPost(0.35, 0.08, camera!.y),
      ...counter("sample-counter", { x: 0, z: 2, yaw: 0, measure: partner.measure }, [
        { subject: "sample", producer: "createRemote" },
      ], compiler),
    ] };
    },
  ),
  staged(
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
    { volunteer: "f1" },
    ({ volunteer }, compiler) => ({ performers: [
      person("volunteer", volunteer.body, 0, 0, 0, [
        act("pickUp", { prop: "bottle", handle: "body", hand: "right", lift: 0.08, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
        act("throwObject", {
          prop: "bottle",
          side: "right",
          aim: {
            type: "angle",
            target: { type: "site", entity: "basket", site: "inside" },
            elevation: 32,
          },
          style: "toss",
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
          style: "toss",
        }),
        act("fistPump", { ...SCENE_GESTURES.fistPump, repeat: { ...SCENE_GESTURES.fistPump.repeat, count: 1 } }),
      ]),
    ],
    objects: [
      ...counter("counter", { x: 0, z: 0, yaw: 0, measure: volunteer.measure }, [
        { subject: "bottle", producer: "createDrinkware", kind: "waterBottle", params: BOTTLE },
        { subject: "bottle2", producer: "createDrinkware", kind: "waterBottle", side: "left", params: BOTTLE },
      ], compiler),
      object("basket", "createCarryBasket", undefined, 0, 1, 0, 0, {
        mass: 0.8,
        wall: 0.006,
        grip: 0.02,
        clearance: 0.06,
      }),
    ] }),
  ),
];
