import { AutoMovieMotionHumanGroove as Groove } from "../../primitives/human/authoring/dance/AutoMovieMotionHumanGroove";
import { GESTURE_FACES } from "../gesture/GESTURE_FACES";
import { DANCE_HANDS } from "./DANCE_HANDS";
import type { IDanceRoutine } from "./IDanceRoutine";
import { handBeats } from "./handBeats";
import { sideSteps } from "./sideSteps";

/** Casual dances at a party. Every number of these tables is an authored choice. */
export const PARTY_GROOVES = {
  /** Step and touch from side to side, one arm and then the other in the air. */
  stepTouch: {
    beats: 4, steps: sideSteps(0.7), lift: 0.02, face: GESTURE_FACES.grin,
    moves: [
      { type: "bounce", knee: 14, pitch: 2 },
      { type: "joints", angles: { spine: [0, 4, 0] }, other: { spine: [0, -4, 0] } },
      Groove.shoulders({ degrees: 5 }),
      Groove.nod({ degrees: 6 }),
    ],
    hands: [
      ...handBeats("left", [DANCE_HANDS.air, DANCE_HANDS.low, DANCE_HANDS.air, DANCE_HANDS.low]),
      ...handBeats("right", [DANCE_HANDS.low, DANCE_HANDS.air, DANCE_HANDS.low, DANCE_HANDS.air]),
    ],
  },

  /** The hips go from side to side over planted feet and the fingers snap on two and four. */
  swaySnap: {
    beats: 4, face: GESTURE_FACES.smile,
    moves: [
      { type: "sway", shift: { shares: { hipHalfWidth: 0.45 } }, twist: 8 },
      { type: "bounce", knee: 10, pitch: 0 },
      Groove.nod({ degrees: 5, pattern: [0.5, 1] }),
    ],
    hands: (["left", "right"] as const).flatMap((
      side,
    ): readonly IDanceRoutine.IHand[] => [
      { at: 0, until: 1, side, place: DANCE_HANDS.low },
      { at: 4, until: 5, side, place: DANCE_HANDS.high, emblem: "snap" },
      { at: 8, until: 9, side, place: DANCE_HANDS.low },
      { at: 12, until: 13, side, place: DANCE_HANDS.high, emblem: "snap" },
    ]),
  },
} as const satisfies Readonly<Record<string, IDanceRoutine>>;
