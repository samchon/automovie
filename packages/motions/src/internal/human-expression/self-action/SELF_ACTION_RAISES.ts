import type { IAutoMovieMotionHumanSelfAction } from "@automovie/interface";

import type { IHumanSelfActionPlace } from "./IHumanSelfActionPlace";
import type { IHumanSelfActionRaise } from "./IHumanSelfActionRaise";
import { RAISED } from "./RAISED";
import { SWEPT } from "./SWEPT";

/**
 * The raising self actions' places, from the historical self action's target
 * grid (`touch/internal/selfAction.ts` before 6d4e3e4b35): 0.92 of the arm
 * above the shoulder as a raised hand stands, a tenth of the arm ahead, for
 * the stretch, the hands flat; as high and half a shoulder's half width
 * outside the joint for victory, the hands fists, as winners raise their arms
 * above the shoulders and away from the body with fists clenched (Hwang and
 * Matsumoto 2014, Motivation and Emotion); at eye height, 0.6 of the arm
 * ahead and a quarter of the shoulder's half width outside for the fist pump,
 * so the forearm rises upright to it from an elbow below the shoulder and
 * ahead of the body (nearer, no elbow below the shoulder reaches it, and the
 * upper arm stands out level). Every hand stands fingers up, the palms facing
 * each other (`RAISED`). The overhead arms sweep up through the arm held level at
 * the shoulder's height, ahead for the stretch and ahead and out for victory,
 * so the hand does not climb the body's side, the fingers ahead (`SWEPT`).
 * Every share is provisional.
 */
export const SELF_ACTION_RAISES: Readonly<
  Record<
    Exclude<IAutoMovieMotionHumanSelfAction.Kind, "neckRoll" | "shoulderRoll">,
    IHumanSelfActionRaise
  >
> = {
  stretch: {
    place: overhead(0),
    via: level(0, 0.9),
    shape: "flat",
    surface: "palm",
    both: true,
  },
  victory: {
    place: overhead(0.5),
    via: level(0.64, 0.64),
    shape: "fist",
    surface: "fist",
    both: true,
  },
  fistPump: {
    place: {
      share: { x: 0, y: "eye", z: 0.6 },
      outside: 0.25,
      rotation: RAISED,
    },
    via: null,
    shape: "fist",
    surface: "fist",
    both: false,
  },
};

function overhead(outside: number): IHumanSelfActionPlace {
  return {
    share: { x: 0, y: 0.92, z: 0.1 },
    outside,
    rotation: RAISED,
  };
}

function level(x: number, z: number): IHumanSelfActionPlace {
  return {
    share: { x, y: 0, z },
    outside: 0,
    rotation: SWEPT,
  };
}
