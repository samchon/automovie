import type {
  IAutoMovieMotionHumanBearing,
  IAutoMovieMotionHumanCarried,
} from "@automovie/interface";

import { HUMAN_CARRIED_DRAG_KEYS } from "./HUMAN_CARRIED_DRAG_KEYS";

/**
 * How each named carry rests a person on their bearer.
 *
 * - `piggyback`: chest on the back, legs about the waist, hands under the
 *   thighs.
 * - `cradle`: across the forearms before the chest.
 * - `overShoulder`: the fireman's carry across both shoulders, the head on the
 *   bearer's left. The right arm passes between the legs and grasps the wrist (US
 *   Army FM 21-11, First Aid for Soldiers).
 * - `supported` and `supportedLeft`: side by side, an arm across the helper's
 *   shoulders with its wrist held in the far hand, and the near arm about the
 *   waist (US Army MD0001, one-man supporting carry). A helper too short for the
 *   far hip takes the back of the waist (St John Ambulance, St Andrew's First Aid
 *   and British Red Cross, First Aid Manual, 10th ed., Dorling Kindersley 2014,
 *   "Moving a casualty").
 * - `waistLift`: face to face, the belly at the lifter's chest.
 * - `overheadLift`: prone above the head at the arms' full reach.
 * - `shoulders`: a child astride the neck, the shins held before the chest.
 * - `twoHandSeat` (US Army MD0001 §2-21) and `fourHandSeat` (§2-22), with the
 *   second bearer's `Right` keys: sideways between two bearers on their locked
 *   hands, reclined or upright.
 *
 * Angles are degrees, offsets arm lengths. All of them are provisional, set from
 * these descriptions.
 */
export const HUMAN_CARRIED_KEYS: Readonly<
  Record<
    IAutoMovieMotionHumanCarried.Carry,
    IAutoMovieMotionHumanBearing.ICoupleKey
  >
> = {
  piggyback: {
    rests: "sternum",
    on: "upperBack",
    turn: 0,
    pitch: 20,
    legs: [70, 80, 25],
    straddles: true,
    clings: ["shoulderLeft", "shoulderRight"],
    holds: [
      {
        grips: { type: "borne", region: "thighOuterLeft" },
        place: { region: "hipLeft", offset: { out: 0.15, up: 0, forward: -0.1 } },
      },
      {
        grips: { type: "borne", region: "thighOuterRight" },
        place: { region: "hipRight", offset: { out: 0.15, up: 0, forward: -0.1 } },
      },
    ],
  },
  cradle: {
    rests: "ribsLeft",
    on: "sternum",
    turn: 90,
    pitch: -50,
    legs: [80, 70, 0],
    clings: [null, null],
    holds: [
      {
        grips: { type: "borne", region: "upperBack" },
        place: {
          region: "sternum",
          offset: { out: 0.25, up: -0.15, forward: 0.35 },
        },
        // Support the back with the fingers along it toward the head.
        fingers: { x: 0, y: 1, z: 0 },
        shape: "flat",
      },
      {
        grips: { type: "borne", region: "kneeRight" },
        place: {
          region: "sternum",
          offset: { out: 0.25, up: -0.15, forward: 0.35 },
        },
      },
    ],
  },
  overShoulder: {
    rests: "abdomen",
    on: "yoke",
    turn: 90,
    pitch: 85,
    legs: [20, 20, 0],
    // The right arm hangs before the bearer's chest.
    arms: [null, [90, 0, 0]],
    clings: [null, null],
    holds: [
      null,
      {
        grips: { type: "borne", region: "wristRight" },
        place: {
          region: "shoulderRight",
          offset: { out: 0.1, up: -0.3, forward: 0.3 },
        },
      },
    ],
  },
  supported: {
    rests: "ribsLeft",
    on: "ribsRight",
    turn: 0,
    pitch: 0,
    legs: [0, 5, 0],
    ground: true,
    clings: ["shoulderLeft", null],
    holds: [
      {
        grips: { type: "borne", region: "wristLeft" },
        place: {
          region: "shoulderLeft",
          offset: { out: 0, up: 0, forward: 0.15 },
        },
      },
      {
        grips: { type: "borne", region: "hipRight" },
        place: {
          region: "hipRight",
          offset: { out: 0.45, up: 0.1, forward: 0 },
        },
      },
    ],
    nearer: [["wristLeft", "lowerBack"]],
  },
  supportedLeft: {
    rests: "ribsRight",
    on: "ribsLeft",
    turn: 0,
    pitch: 0,
    legs: [0, 5, 0],
    ground: true,
    clings: [null, "shoulderRight"],
    holds: [
      {
        grips: { type: "borne", region: "hipLeft" },
        place: {
          region: "hipLeft",
          offset: { out: 0.45, up: 0.1, forward: 0 },
        },
      },
      {
        grips: { type: "borne", region: "wristRight" },
        place: {
          region: "shoulderRight",
          offset: { out: 0, up: 0, forward: 0.15 },
        },
      },
    ],
    nearer: [["lowerBack", "wristRight"]],
  },
  waistLift: {
    rests: "abdomen",
    on: "sternum",
    turn: 180,
    pitch: 0,
    legs: [20, 40, 0],
    clings: ["shoulderRight", "shoulderLeft"],
    // Face to face, each hand takes the hip of the other side.
    holds: [
      {
        grips: { type: "borne", region: "hipRight" },
        place: { region: "sternum", offset: { out: 0.2, up: 0, forward: 0.3 } },
      },
      {
        grips: { type: "borne", region: "hipLeft" },
        place: { region: "sternum", offset: { out: 0.2, up: 0, forward: 0.3 } },
      },
    ],
  },
  overheadLift: {
    rests: "abdomen",
    on: "nape",
    turn: 0,
    pitch: 90,
    legs: [0, 0, 0],
    rise: 1,
    clings: [null, null],
    holds: [
      {
        grips: { type: "borne", region: "hipLeft" },
        place: { region: "shoulderLeft", offset: { out: 0, up: 1, forward: 0 } },
      },
      {
        grips: { type: "borne", region: "hipRight" },
        place: { region: "shoulderRight", offset: { out: 0, up: 1, forward: 0 } },
      },
    ],
  },
  shoulders: {
    rests: "seat",
    on: "yoke",
    turn: 0,
    pitch: 0,
    legs: [70, 90, 30],
    straddles: true,
    clings: ["templeLeft", "templeRight"],
    holds: [
      { grips: { type: "borne", region: "shinLeft" } },
      { grips: { type: "borne", region: "shinRight" } },
    ],
  },
  // A hand seat touches neither trunk, so it names no resting region.
  twoHandSeat: {
    turn: -90,
    pitch: -40,
    legs: [50, 90, 0],
    clings: [null, null],
    holds: [
      {
        grips: {
          type: "bearer",
          role: "second",
          region: "wristRight",
          at: "lowerBack",
        },
        place: { region: "hipLeft", offset: { out: 0, up: 0.1, forward: 0.35 } },
      },
      {
        grips: {
          type: "bearer",
          role: "second",
          region: "wristLeft",
          at: "seat",
        },
        place: { region: "hipRight", offset: { out: 0, up: 0.1, forward: 0.35 } },
      },
    ],
  },
  twoHandSeatRight: {
    turn: 90,
    pitch: -40,
    legs: [50, 90, 0],
    clings: [null, null],
    holds: [
      {
        grips: {
          type: "bearer",
          role: "bearer",
          region: "wristRight",
          at: "seat",
        },
        place: { region: "hipLeft", offset: { out: 0, up: 0.1, forward: 0.35 } },
      },
      {
        grips: {
          type: "bearer",
          role: "bearer",
          region: "wristLeft",
          at: "lowerBack",
        },
        place: { region: "hipRight", offset: { out: 0, up: 0.1, forward: 0.35 } },
      },
    ],
  },
  fourHandSeat: {
    turn: -90,
    pitch: 0,
    legs: [90, 90, 0],
    clings: [null, "yoke"],
    holds: [
      {
        grips: {
          type: "bearer",
          role: "second",
          region: "wristRight",
          at: "seat",
        },
        place: { region: "hipLeft", offset: { out: 0, up: 0.1, forward: 0.35 } },
      },
      {
        grips: { type: "own", region: "wristLeft", at: "seat" },
        place: { region: "hipRight", offset: { out: 0, up: 0.1, forward: 0.35 } },
      },
    ],
  },
  fourHandSeatRight: {
    turn: 90,
    pitch: 0,
    legs: [90, 90, 0],
    clings: ["yoke", null],
    holds: [
      {
        grips: {
          type: "bearer",
          role: "bearer",
          region: "wristRight",
          at: "seat",
        },
        place: { region: "hipLeft", offset: { out: 0, up: 0.1, forward: 0.35 } },
      },
      {
        grips: { type: "own", region: "wristLeft", at: "seat" },
        place: { region: "hipRight", offset: { out: 0, up: 0.1, forward: 0.35 } },
      },
    ],
  },
  ...HUMAN_CARRIED_DRAG_KEYS,
};
