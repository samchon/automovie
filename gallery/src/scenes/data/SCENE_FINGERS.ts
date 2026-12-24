import type { IAutoMovieMotionFrameTargetSite, IAutoMovieMotionHumanInstrumentPassage, IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieMotionHumanFingerActs } from "@automovie/motions";

import { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";
import type { IScene } from "../structures/IScene";
import { SceneBuild } from "./SceneBuild";
import { sceneFrame } from "./sceneFrame";

const { act, object, person, scene, seat } = SceneBuild;
const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;

const BAR_PARAMS = { mass: 79, length: 1.8 } as const;
/** A pedal's lever ahead of its pivot and the thickness of its plate, metres. */
const PEDAL = { projection: 0.095, thickness: 0.012 } as const;
const PIANO_PARAMS = {
  width: 1.53, height: 1.21, depth: 0.61, mass: 228,
  keyHeight: 28 * 0.0254, octave: 0.165, keyLength: 0.15,
  blackLength: 0.095, dip: 0.01, blackRise: 0.5 * 0.0254,
  white: 0.02, blackWidth: 0.0137, gap: 0.001, cheek: 0.06,
  fallboard: 0.015, bedThickness: 0.04,
  pedal: {
    ...PEDAL, right: 0.09, restHeight: 0.067, width: 0.047, depth: 0.115,
    // Degrees at which the tip of the pedal is pressed down by its own thickness.
    travel: (Math.asin(PEDAL.thickness / PEDAL.projection) * 180) / Math.PI,
  },
} as const;

const PAPER = { type: "site", entity: "paper", site: "face" } as const;
const READY: IAutoMovieVector3 = { x: -0.035, y: 0.025, z: 0.025 };
const SCREEN = { type: "site", entity: "phone", site: "screen" } as const satisfies IAutoMovieMotionFrameTargetSite;

/** A short two-note pattern on the stock guitar's third and second strings. */
const GUITAR: IAutoMovieMotionHumanInstrumentPassage & { duration: number } = {
  instrument: {
    type: "fretted", fretPrefix: "fret", prop: "guitar", frets: 20, stop: "left", sound: "strum",
    strings: [64, 59, 55, 50, 45, 40].map((pitch, index) => ({ site: `string${index + 1}`, pitch })),
  },
  support: { type: "lap", side: "left", site: "lap" },
  duration: 1.4,
  strums: [{ time: 0.8, start: 0.7, end: 1.05 }],
  notes: [
    { pitch: 59, time: 0.8, duration: 0.42, fretTiming: { site: "string3", stop: 0.58, sound: 0.8 } },
    { pitch: 64, time: 0.8, duration: 0.42, fretTiming: { site: "string2", stop: 0.58, sound: 0.86 } },
  ],
};

/** One right-thumb key and lift relative to the screen in the left hand. */
function tap(x: number, z: number): AutoMovieMotionHumanFingerActs.IThumbTap {
  return {
    side: "right",
    key: { type: "offset", of: SCREEN, transform: { position: { x, y: 0, z }, rotation: IDENTITY } },
    hover: { type: "offset", of: SCREEN, transform: { position: { x, y: 0.012, z }, rotation: IDENTITY } },
    approach: 0.28, dwell: 0.09, lift: 0.15,
  };
}

const FINGERS_ABOUT: SceneBuild.IAbout = {
  id: "fingers",
  title: "Fingers at work",
  summary: "A typist enters a note, a pianist and a guitarist play a phrase, and a writer turns her pen after writing and taps a reply on her phone.",
  setting: "work",
  roles: { typ: "typist", pia: "pianist", gui: "guitarist", wri: "writer" },
  needs: [],
};

/** Hand contact on actual keys, strings, a pen and a held screen. */
export const SCENE_FINGERS: IScene = SceneBuild.lazyScene(
  FINGERS_ABOUT,
  (compiler) => {
    /** Match the counter, paper and keys to the actual stock supports. */
    const barTop: number = ArchetypeRegistry.build(
      "createTable",
      { kind: "bar", ...BAR_PARAMS },
      3,
      compiler,
    ).affordance("top").frame.translation.y;
    const piano = ArchetypeRegistry.build("createUprightPiano", PIANO_PARAMS, 1, compiler);
    const pianoZ: number = 0.38 + piano.affordance("keybed").frame.translation.z;
    return scene(
      FINGERS_ABOUT,
      "fingers",
      [
        person("typ", "f1", -3, 0, 0, [
          act("typeText", { keyboard: "keyboard", text: "room twelve" }, { anchor: "typing" }),
        ]),
        person("pia", "f2", -1, 0, 0, [
          act("everydaySit", { seat: seat("piano-seat"), descent: 0.55, forward: 0.35, settle: 0.4, hold: 0.5 }),
          act("play", {
            instrument: { type: "keys", prefix: "key", prop: "piano", zero: 20, travel: piano.dimensions.dip! },
            sides: ["right"],
            duration: 1.7,
            notes: [
              { pitch: 60, time: 0.3, duration: 0.25, side: "right", digit: "indexTip" },
              { pitch: 62, time: 0.72, duration: 0.22, side: "right", digit: "middleTip" },
              { pitch: 64, time: 1.12, duration: 0.3, side: "right", digit: "ringTip" },
            ],
          }, { anchor: "piano-phrase" }),
        ]),
        person("gui", "m1", 1, 0, 0, [
          act("everydaySit", { seat: seat("guitar-seat"), descent: 0.55, forward: 0.35, settle: 0.4, hold: 0.5 }),
          act("play", GUITAR, { anchor: "guitar-phrase" }),
        ]),
        person("wri", "f1", 3, 0, 0, [
          act("pickUp", { prop: "pen", handle: "grip", hand: "right", lift: 0.06, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("right") }),
          act("bring", {
            width: 0.06,
            hold: 0.2,
            approach: 0.4,
            hands: { right: { prop: "pen", site: "face", target: {
              type: "offset", of: PAPER, transform: { position: READY, rotation: { x: 1, y: 0, z: 0, w: 0 } },
            } } },
          }),
          act("write", {
            tool: "pen", tip: "face", side: "right", surface: PAPER, ready: READY,
            first: { x: -0.035, z: 0.025 },
            segments: [
              { point: { x: -0.015, z: 0.02 }, seconds: 0.23 },
              { point: { x: 0.007, z: -0.018 }, seconds: 0.32 },
            ],
            lifted: { x: 0.007, y: 0.018, z: -0.018 }, approach: 0.2, lift: 0.25,
          }, { anchor: "written-mark" }),
          act("regrasp", { prop: "pen", side: "right", move: { type: "twist", axis: "grip", angle: 25 }, duration: 0.55 }, { anchor: "pen-turn" }),
          act("putDown", { type: "world", prop: "pen", hand: "right", to: { x: 2.78, y: barTop, z: 0.45 }, carry: 0.45, releaseSeconds: 0.2, release: 0.35, setback: 0.05, retreat: 0.05 }),
          act("pickUp", { prop: "phone", handle: "grip", hand: "left", lift: 0.06, reach: 0.45, gripClosed: 0.12, liftOff: 0.2, lifted: 0.35, carry: SceneBuild.carryTarget("left") }),
          act("bring", {
            width: 0.08,
            hold: 0.2,
            approach: 0.4,
            hands: { left: { prop: "phone", site: "screen", target: {
              type: "world",
              transform: {
                position: { x: 3.04, y: 1.22, z: 0.39 },
                rotation: sceneFrame.facing({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: -1 }, { x: -1, y: 0, z: 0 }).rotation,
              },
            } } },
          }),
          act("text", {
            held: { prop: "phone", screen: "screen", wrist: { position: { x: 0.088, y: 0.035, z: 0.063 }, rotation: IDENTITY } },
            taps: [tap(0.016, 0.016), tap(0.001, 0.021), tap(0.013, 0.031)],
            settle: 0.35,
          }, { anchor: "text-reply" }),
        ]),
      ],
      [
        { ...object("typing-counter", "createTable", "bar", -3, 0.68, 180, 0, BAR_PARAMS), fixed: true },
        object("keyboard", "createDesktopKeyboard", undefined, -3, 0.36, 180, barTop, { margin: 0.01 }),
        { ...object("piano", "createUprightPiano", undefined, -1, pianoZ, 180, 0, PIANO_PARAMS), fixed: true },
        { ...object("piano-seat", "createSeat", "dining", -1, -0.18, 0, 0, { mass: 5 }), fixed: true },
        { ...object("guitar-seat", "createSeat", "dining", 1, -0.18, 0, 0, { mass: 5 }), fixed: true },
        {
          ...object("guitar", "createGuitar", undefined, 1, 0, 0, 0, {
            bodyLength: 0.5, bodyWidth: 0.39, bodyDepth: 0.12, neckThickness: 0.022, mass: 2.1,
            head: 0.19, headWidthRatio: 1.6,
          }),
          worn: {
            subject: "gui", bone: "leftUpperLeg", contact: { site: "lap", region: "thighFrontLeft" },
            offset: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY },
          },
        },
        { ...object("writing-counter", "createTable", "bar", 3, 0.68, 180, 0, BAR_PARAMS), fixed: true },
        object("paper", "createPaper", "sheet", 2.93, 0.39, 0, barTop, {
          width: 0.21, length: 0.29, thickness: 0.0002, mass: 0.005,
        }),
        object("pen", "createPen", undefined, 2.78, 0.39, 0, barTop, {
          length: 0.14, thickness: 0.009, mass: 0.012,
        }),
        object("phone", "createPhone", undefined, 3.22, 0.4, 180, barTop),
      ],
    );
  },
);
