import { AutoMovieMotionHumanGroove as Groove } from "../../primitives/human/authoring/dance/AutoMovieMotionHumanGroove";
import { DANCE_HANDS } from "./DANCE_HANDS";
import type { IDanceRoutine } from "./IDanceRoutine";
import { sideSteps } from "./sideSteps";

/** Loose dances in a club. */
export const CLUB_GROOVES = {
  /** A small step and tap, the bent arms pumping between waist and chest. */
  stepTap: {
    beats: 4, steps: sideSteps(0.45), lift: 0.015,
    moves: [{ type: "bounce", knee: 16, pitch: 3 }, Groove.shoulders({ degrees: 8 }), Groove.nod({ degrees: 8 })],
    hands: [
      { at: 0, until: 1, side: "left", place: DANCE_HANDS.high }, { at: 0, until: 1, side: "right", place: DANCE_HANDS.low },
      { at: 4, until: 5, side: "left", place: DANCE_HANDS.low }, { at: 4, until: 5, side: "right", place: DANCE_HANDS.high },
      { at: 8, until: 9, side: "left", place: DANCE_HANDS.high }, { at: 8, until: 9, side: "right", place: DANCE_HANDS.low },
      { at: 12, until: 13, side: "left", place: DANCE_HANDS.low }, { at: 12, until: 13, side: "right", place: DANCE_HANDS.high },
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
