import { AutoMovieMotionHumanGroove as Groove } from "../../primitives/human/authoring/dance/AutoMovieMotionHumanGroove";
import { GESTURE_FACES } from "../gesture/GESTURE_FACES";
import { DANCE_HANDS } from "./DANCE_HANDS";
import type { IDanceRoutine } from "./IDanceRoutine";

const UP = { x: 0, y: 1, z: 0 } as const;
const AHEAD = { x: 0, y: 0, z: 1 } as const;
const INWARD = { x: -1, y: 0, z: 0 } as const;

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
    moves: [{ type: "sway", shift: { shares: { hipHalfWidth: 0.55 } }, first: "right" }, { type: "bounce", knee: 12, pitch: 0 }],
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
      { type: "sway", shift: { shares: { hipHalfWidth: 0.55 } }, twist: 6 },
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
      { at: 10, until: 13, side: "left", place: DANCE_HANDS.low },
    ],
  },
} as const satisfies Readonly<Record<string, IDanceRoutine>>;
