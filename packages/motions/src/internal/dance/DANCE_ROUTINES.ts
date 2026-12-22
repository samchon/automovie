import { AutoMovieMotionHumanGroove as Groove } from "../../primitives/human/authoring/dance/AutoMovieMotionHumanGroove";
import { GESTURE_FACES } from "../gesture/GESTURE_FACES";
import type { IHandPlace } from "../gesture/IHandPlace";
import type { IDanceRoutine } from "./IDanceRoutine";

const UP = { x: 0, y: 1, z: 0 } as const;
const AHEAD = { x: 0, y: 0, z: 1 } as const;
const INWARD = { x: -1, y: 0, z: 0 } as const;

/** Loose hands at the waist and before the chest. */
const LOW: IHandPlace = { from: { side: "hip" }, out: 0.2, up: 0.5, ahead: 0.7, fingers: { x: -0.3, y: 0.2, z: 1 }, palm: INWARD };
const HIGH: IHandPlace = { from: { side: "shoulder" }, up: -0.3, ahead: 0.7, fingers: { x: -0.4, y: 1, z: 0.5 }, palm: INWARD };

/** One foot out, the other beside it, and back again. */
const step = (out: number): readonly IDanceRoutine.IStep[] => [
  { at: 0, side: "left", out },
  { at: 4, side: "right", out: -out },
  { at: 8, side: "right", out: 0 },
  { at: 12, side: "left", out: 0 },
];

/** Casual dances at a party. Every number of these tables is an authored choice. */
export const PARTY_GROOVES = {
  /** Step and touch from side to side, one arm and then the other in the air. */
  stepTouch: {
    beats: 4, steps: step(0.7), lift: 0.02, face: GESTURE_FACES.grin,
    moves: [
      { type: "bounce", knee: 14, pitch: 2 },
      {
        type: "joints",
        angles: { leftUpperArm: [70, 45, 0], leftLowerArm: [70, 0, 0], spine: [0, 4, 0] },
        other: { rightUpperArm: [70, 45, 0], rightLowerArm: [70, 0, 0], spine: [0, -4, 0] },
      },
      Groove.shoulders({ degrees: 5 }),
      Groove.nod({ degrees: 6 }),
    ],
  },

  /** The hips go from side to side over planted feet and the fingers snap on two and four. */
  swaySnap: {
    beats: 4, face: GESTURE_FACES.smile,
    moves: [
      { type: "sway", shift: 0.04, twist: 8 },
      { type: "bounce", knee: 10, pitch: 0 },
      Groove.nod({ degrees: 5, pattern: [0.5, 1] }),
    ],
    hands: (["left", "right"] as const).flatMap((side): readonly IDanceRoutine.IHand[] => [
      { at: 0, until: 1, side, place: LOW },
      { at: 4, until: 5, side, place: HIGH, emblem: "snap" },
      { at: 8, until: 9, side, place: LOW },
      { at: 12, until: 13, side, place: HIGH, emblem: "snap" },
    ]),
  },
} as const satisfies Readonly<Record<string, IDanceRoutine>>;

/** The head and the shoulders of somebody who listens. */
export const HEAD_BOB: IDanceRoutine = {
  beats: 2,
  moves: [Groove.nod({ degrees: 12 }), Groove.shoulders({ degrees: 4, together: true, pattern: [0.6, 1] })],
};

/** Loose dances in a club. */
export const CLUB_GROOVES = {
  /** A small step and tap, the bent arms pumping between waist and chest. */
  stepTap: {
    beats: 4, steps: step(0.45), lift: 0.015,
    moves: [{ type: "bounce", knee: 16, pitch: 3 }, Groove.shoulders({ degrees: 8 }), Groove.nod({ degrees: 8 })],
    hands: [
      { at: 0, until: 1, side: "left", place: HIGH }, { at: 0, until: 1, side: "right", place: LOW },
      { at: 4, until: 5, side: "left", place: LOW }, { at: 4, until: 5, side: "right", place: HIGH },
      { at: 8, until: 9, side: "left", place: HIGH }, { at: 8, until: 9, side: "right", place: LOW },
      { at: 12, until: 13, side: "left", place: LOW }, { at: 12, until: 13, side: "right", place: HIGH },
    ],
  },

  /** The weight goes over from foot to foot, one shoulder rolling more than the other. */
  weightShift: {
    beats: 2,
    moves: [
      { type: "sway", shift: 0.05, twist: 5 },
      { type: "bounce", knee: 12, pitch: 2 },
      { type: "joints", angles: { leftShoulder: [-6, 9, 0] }, other: { rightShoulder: [-3, 5, 0] } },
      Groove.nod({ degrees: 8 }),
      {
        type: "joints",
        angles: { leftUpperArm: [20, 12, 0], leftLowerArm: [75, 0, 0] },
        other: { rightUpperArm: [20, 12, 0], rightLowerArm: [75, 0, 0] },
      },
    ],
  },
} as const satisfies Readonly<Record<string, IDanceRoutine>>;

/** Street dances low in the knees. */
export const HIP_HOP_GROOVES = {
  /** A cross step, a hit of the chest on two and four, and a wave out along the right arm. */
  crossWave: {
    beats: 4, lift: 0.02,
    steps: [
      { at: 0, side: "right", out: -1.4, ahead: 0.7 },
      { at: 4, side: "left", out: 0.5 },
      { at: 8, side: "right", out: 0 },
      { at: 12, side: "left", out: 0 },
    ],
    moves: [
      { type: "bounce", knee: 28, pitch: 8, pattern: [1, 0.6] },
      { type: "joints", snap: 0.08, pattern: [0, 1], angles: { chest: [-9, 0, 0] } },
      { type: "joints", snap: 0.06, pattern: [1, 0, 0, 0], angles: { leftLowerArm: [60, 0, 0], rightLowerArm: [60, 0, 0] } },
      Groove.nod({ degrees: 8 }),
    ],
    waves: [{
      at: 8,
      chain: [
        { rightShoulder: [0, 12, 0] }, { rightUpperArm: [0, 40, 0] }, { rightLowerArm: [45, 0, 0] },
        { rightHand: [-30, 0, 0] },
        { rightIndexProximal: [35, 0, 0], rightMiddleProximal: [35, 0, 0], rightRingProximal: [35, 0, 0], rightLittleProximal: [35, 0, 0] },
      ],
    }],
  },

  /** Planted feet, and a stop of ribs and shoulders on every beat. */
  isolation: {
    beats: 4,
    moves: [
      { type: "bounce", knee: 24, pitch: 6 },
      { type: "joints", snap: 0.07, angles: { chest: [-8, 0, 0] }, other: { chest: [6, 0, 0] } },
      Groove.shoulders({ degrees: 12, snap: 0.07, pattern: [0, 1] }),
    ],
  },
} as const satisfies Readonly<Record<string, IDanceRoutine>>;

/** Short pop routines. */
export const POP_ROUTINES = {
  /** Every joint stops at once and starts again on the next beat. */
  robot: {
    beats: 4,
    moves: [
      { type: "joints", snap: 0.09, angles: { leftUpperArm: [60, 0, 0], leftLowerArm: [90, 0, 0] }, other: { rightUpperArm: [60, 0, 0], rightLowerArm: [90, 0, 0] } },
      { type: "joints", snap: 0.09, angles: { chest: [0, 0, 18], head: [0, 0, 20] }, other: { chest: [0, 0, -18], head: [0, 0, -20] } },
    ],
  },

  /** One finger up to the side and down across the body, the other hand on the hip. */
  disco: {
    beats: 4, face: GESTURE_FACES.grin,
    moves: [{ type: "sway", shift: 0.05, first: "right" }, { type: "bounce", knee: 12, pitch: 0 }],
    hands: [
      { at: 0, until: 2, side: "right", emblem: "count1", place: { from: { side: "shoulder" }, out: 0.9, up: 1.5, ahead: 0.3, fingers: { x: 0.6, y: 1, z: 0.2 }, palm: AHEAD } },
      { at: 4, until: 6, side: "right", emblem: "count1", place: { from: { side: "hip" }, out: -1.4, up: 0.3, ahead: 0.9, fingers: { x: -0.8, y: -0.8, z: 0.4 }, palm: { x: 0, y: 0, z: -1 } } },
      { at: 8, until: 10, side: "right", emblem: "count1", place: { from: { side: "shoulder" }, out: 0.9, up: 1.5, ahead: 0.3, fingers: { x: 0.6, y: 1, z: 0.2 }, palm: AHEAD } },
      { at: 12, until: 13, side: "right", emblem: "count1", place: { from: { side: "hip" }, out: -1.4, up: 0.3, ahead: 0.9, fingers: { x: -0.8, y: -0.8, z: 0.4 }, palm: { x: 0, y: 0, z: -1 } } },
      { at: 0, until: 13, side: "left", place: { from: { side: "hip" }, out: 0.15, up: 0.1, ahead: 0.05, fingers: { x: -0.6, y: -0.3, z: 1 }, palm: INWARD } },
    ],
  },

  /** Little finger hearts on the offbeats and a victory sign by the cheek, over weight that goes from foot to foot. */
  popChorus: {
    beats: 4, face: GESTURE_FACES.grin,
    moves: [
      { type: "sway", shift: 0.05, twist: 6 },
      { type: "bounce", knee: 14, pitch: 0 },
      Groove.shoulders({ degrees: 6 }),
      { type: "joints", angles: { head: [0, 8, 0] }, other: { head: [0, -8, 0] } },
    ],
    hands: [
      ...(["left", "right"] as const).map((side): IDanceRoutine.IHand => ({
        at: 2, until: 5, side, emblem: "fingerHeart",
        place: { from: { side: "shoulder" }, out: -0.2, up: 0, ahead: 0.8, fingers: UP, palm: INWARD },
      })),
      { at: 10, until: 13, side: "right", emblem: "victory", place: { from: { side: "cheek" }, out: 0.45, up: 0.15, ahead: 0.3, fingers: UP, palm: AHEAD } },
      { at: 10, until: 13, side: "left", place: LOW },
    ],
  },
} as const satisfies Readonly<Record<string, IDanceRoutine>>;
