import type { IAutoMovieMotionHumanGestureStroke } from "@automovie/interface";

import type { IGestureArm } from "./IGestureArm";

/** Open palms ahead of the waist, each clear of the thigh below it. */
const OFFERED: IGestureArm = {
  both: true,
  shape: "flat",
  place: {
    out: {
      shares: {
        shoulderHalfWidth: 1,
        handBreadth: 0.75,
        upperArm: 0.15,
        forearm: 0.15,
      },
    },
    up: { shares: { waistHeight: 1 } },
    forward: { shares: { upperArm: 0.4, forearm: 0.4 } },
  },
  fingers: { out: 0.25, up: 0, forward: 0.75 },
  palm: { out: 0, up: 1, forward: 0 },
  stroke: { type: "push", by: { out: 0, up: 0.03, forward: 0 } },
};

/**
 * Each placed hand gesture, sized to the performer (every place and excursion
 * provisional).
 *
 * A wave stands beside the head at eye height. A raised hand and a cheer stand
 * overhead. A fist pump takes its place and its drop from the scene. A clap
 * starts with the palms apart and meets in the middle of each repetition.
 */
export const GESTURE_ARMS: Readonly<
  Partial<Record<IAutoMovieMotionHumanGestureStroke.Kind, IGestureArm>>
> = {
  wave: {
    shape: "flat",
    place: {
      out: { shares: { shoulderHalfWidth: 1.5 } },
      up: { shares: { eyeHeight: 1 } },
      forward: { shares: { upperArm: 0.25, forearm: 0.25 } },
    },
    fingers: { out: 0, up: 1, forward: 0 },
    palm: { out: 0, up: 0, forward: 1 },
    stroke: { type: "swing", by: { out: -0.06, up: 0, forward: 0 } },
  },
  raiseHand: {
    shape: "flat",
    place: {
      out: { shares: { shoulderHalfWidth: 1 } },
      up: { shares: { shoulderHeight: 1, upperArm: 0.92, forearm: 0.92 } },
      forward: { shares: { upperArm: 0.1, forearm: 0.1 } },
    },
    fingers: { out: 0, up: 1, forward: 0 },
    palm: { out: 0, up: 0, forward: 1 },
  },
  cheer: {
    both: true,
    shape: "fist",
    place: {
      out: { shares: { shoulderHalfWidth: 1 } },
      up: { shares: { shoulderHeight: 1, upperArm: 0.92, forearm: 0.92 } },
      forward: { shares: { upperArm: 0.1, forearm: 0.1 } },
    },
    fingers: { out: 0, up: 1, forward: 0 },
    palm: { out: 0, up: 0, forward: 1 },
    stroke: { type: "pump", by: { out: 0, up: 0.08, forward: 0 } },
  },
  fistPump: {
    shape: "fist",
    fingers: { out: 0, up: 1, forward: 0 },
    palm: { out: -1, up: 0, forward: 0 },
  },
  stopPalm: {
    shape: "flat",
    place: {
      out: { shares: { shoulderHalfWidth: 0.6 } },
      up: { shares: { shoulderHeight: 1 } },
      forward: { shares: { upperArm: 0.8, forearm: 0.8 } },
    },
    fingers: { out: 0, up: 1, forward: 0 },
    palm: { out: 0, up: 0, forward: 1 },
    stroke: { type: "push", by: { out: 0, up: 0, forward: 0.05 } },
  },
  thumbsDown: {
    shape: "fist",
    place: {
      out: { shares: { shoulderHalfWidth: 1 } },
      up: { shares: { chestHeight: 1 } },
      forward: { shares: { upperArm: 0.6, forearm: 0.6 } },
    },
    // The knuckles tip down so that a straight thumb points down.
    fingers: { out: 0, up: -1, forward: 1 },
    palm: { out: 1, up: 0, forward: 0 },
    elbow: { out: 0.9, up: 0, forward: 0.3 },
  },
  palmsUp: OFFERED,
  shrug: OFFERED,
  beckon: {
    shape: "flat",
    place: {
      out: { shares: { shoulderHalfWidth: 0.6 } },
      up: { shares: { chestHeight: 1, upperArm: -0.05, forearm: -0.05 } },
      forward: { shares: { upperArm: 0.55, forearm: 0.55 } },
    },
    fingers: { out: 0, up: 0, forward: 1 },
    palm: { out: 0, up: 1, forward: 0 },
  },
  clap: {
    both: true,
    shape: "flat",
    place: {
      out: { shares: { upperArm: 0.09, forearm: 0.09 } },
      up: { shares: { chestHeight: 1, upperArm: -0.05, forearm: -0.05 } },
      forward: { shares: { upperArm: 0.46, forearm: 0.46 } },
    },
    fingers: { out: 0, up: 0.5, forward: 0.866 },
    palm: { out: -1, up: 0, forward: 0 },
    meets: "peak",
    stroke: { type: "pump", by: { out: -0.09, up: 0, forward: 0 } },
  },
  rubHands: {
    both: true,
    shape: "flat",
    place: {
      out: {},
      up: { shares: { chestHeight: 1, upperArm: -0.05, forearm: -0.05 } },
      forward: { shares: { upperArm: 0.46, forearm: 0.46 } },
    },
    fingers: { out: 0, up: 0.5, forward: 0.866 },
    palm: { out: -1, up: 0, forward: 0 },
    meets: "always",
    stroke: {
      type: "swing",
      by: { out: 0, up: 0.015, forward: 0.026 },
      opposed: true,
    },
  },
};
