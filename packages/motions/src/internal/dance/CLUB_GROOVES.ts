import { AutoMovieMotionHumanGroove as Groove } from "../../primitives/human/authoring/dance/AutoMovieMotionHumanGroove";
import { DANCE_HANDS } from "./DANCE_HANDS";
import type { IDanceRoutine } from "./IDanceRoutine";
import { handBeats } from "./handBeats";
import { sideSteps } from "./sideSteps";

/** Loose dances in a club. Every number of these tables is an authored choice. */
export const CLUB_GROOVES = {
  /** A small step and tap, the bent arms pumping between waist and chest. */
  stepTap: {
    beats: 4, steps: sideSteps(0.45), lift: 0.015,
    moves: [{ type: "bounce", knee: 16, pitch: 3 }, Groove.shoulders({ degrees: 8 }), Groove.nod({ degrees: 8 })],
    hands: [
      ...handBeats("left", [DANCE_HANDS.high, DANCE_HANDS.low, DANCE_HANDS.high, DANCE_HANDS.low]),
      ...handBeats("right", [DANCE_HANDS.low, DANCE_HANDS.high, DANCE_HANDS.low, DANCE_HANDS.high]),
    ],
  },

  /** The weight goes over from foot to foot, one shoulder rolling more than the other. */
  weightShift: {
    beats: 2,
    moves: [
      { type: "sway", shift: { shares: { hipHalfWidth: 0.55 } }, twist: 5 },
      { type: "bounce", knee: 12, pitch: 2 },
      { type: "joints", angles: { leftShoulder: [-6, 9, 0] }, other: { rightShoulder: [-3, 5, 0] } },
      Groove.nod({ degrees: 8 }),
    ],
    hands: [
      ...handBeats("left", [DANCE_HANDS.high, DANCE_HANDS.low]), ...handBeats("right", [DANCE_HANDS.low, DANCE_HANDS.high]),
    ],
  },
} as const satisfies Readonly<Record<string, IDanceRoutine>>;
