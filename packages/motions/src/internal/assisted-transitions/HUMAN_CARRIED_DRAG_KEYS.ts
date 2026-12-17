import type {
  IAutoMovieMotionHumanBearing,
  IAutoMovieMotionHumanCarriedDrag,
} from "@automovie/interface";

/**
 * How each drag holds a person who trails on the floor.
 *
 * - `armpitDrag`: reclined, the upper back against the dragger's front.
 * - `collarDrag`: on the back, pulled by the clothing behind the neck, the head
 *   between the dragger's forearms.
 * - `ankleDrag`: on the back, pulled feet first by both ankles. The person faces
 *   the dragger, so each hand holds the ankle of the other side.
 *
 * The positions follow the emergency moves of the American Red Cross, First
 * Aid/CPR/AED Participant's Manual. Every angle, in degrees, and offset, in arm
 * lengths, is provisional.
 */
export const HUMAN_CARRIED_DRAG_KEYS: Readonly<
  Record<
    IAutoMovieMotionHumanCarriedDrag.Name,
    IAutoMovieMotionHumanBearing.ICoupleKey
  >
> = {
  armpitDrag: {
    rests: "upperBack",
    on: "abdomen",
    turn: 0,
    pitch: -55,
    legs: [10, 5, 0],
    ground: true,
    clings: [null, null],
    holds: [
      {
        grips: { type: "borne", region: "ribsLeft" },
        place: {
          region: "abdomen",
          offset: { out: 0.2, up: -0.1, forward: 0.2 },
        },
      },
      {
        grips: { type: "borne", region: "ribsRight" },
        place: {
          region: "abdomen",
          offset: { out: 0.2, up: -0.1, forward: 0.2 },
        },
      },
    ],
  },
  collarDrag: {
    rests: "nape",
    on: "thighFrontLeft",
    turn: 0,
    pitch: -70,
    legs: [5, 5, 0],
    ground: true,
    clings: [null, null],
    holds: [
      {
        grips: { type: "borne", region: "nape" },
        place: {
          region: "thighFrontLeft",
          offset: { out: -0.05, up: 0, forward: 0.15 },
        },
      },
      {
        grips: { type: "borne", region: "nape" },
        place: {
          region: "thighFrontRight",
          offset: { out: -0.05, up: 0, forward: 0.15 },
        },
      },
    ],
  },
  ankleDrag: {
    rests: "calfLeft",
    on: "thighFrontRight",
    turn: 180,
    pitch: -90,
    legs: [60, 0, 0],
    ground: true,
    clings: [null, null],
    holds: [
      {
        grips: { type: "borne", region: "calfRight" },
        place: {
          region: "thighFrontLeft",
          offset: { out: 0, up: 0, forward: 0.2 },
        },
      },
      {
        grips: { type: "borne", region: "calfLeft" },
        place: {
          region: "thighFrontRight",
          offset: { out: 0, up: 0, forward: 0.2 },
        },
      },
    ],
  },
};
