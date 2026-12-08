import type {
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanSupport,
} from "@automovie/interface";

import { MAT_POSES } from "./MAT_POSES";

/**
 * The seconds of one move between two keyed stances of a mat exercise: a
 * push-up's lowering or its press, about two seconds a repetition at a
 * moderate cadence (provisional, after ACSM's Guidelines for Exercise Testing
 * and Prescription, 11th ed.).
 */
const MOVE: number = 1;

/** The palms bearing where they are first laid. */
const HANDS: readonly IAutoMovieMotionHumanSupport.IContact[] = [
  { part: "leftHand", kind: "bear" },
  { part: "rightHand", kind: "bear" },
];

/** The toes bearing where they are first laid. */
const FEET: readonly IAutoMovieMotionHumanSupport.IContact[] = [
  { part: "leftFoot", kind: "bear" },
  { part: "rightFoot", kind: "bear" },
];

/** The four contacts of the front support. */
const FRONT: readonly IAutoMovieMotionHumanSupport.IContact[] = [...HANDS, ...FEET];

/** The mat exercise stances around the front support. */
export namespace matStances {
  /**
   * Whether the entry already rests in the front support: both palms bear.
   *
   * @param entry The entry state.
   * @returns True when both hands bear at the entry.
   */
  export function supported(entry: IAutoMovieMotionHumanEntryState): boolean {
    return (["leftHand", "rightHand"] as const).every((hand) =>
      entry.supports.some(({ part }) => part === hand),
    );
  }

  /**
   * Go down from standing into the straight-arm front support: crouch with
   * the palms on the floor ahead, then step each foot back. Arrives at
   * `plank`.
   */
  export function descend(): IAutoMovieMotionHumanSupport.IStance[] {
    return [
      { contacts: FRONT, prefer: MAT_POSES.crouch, duration: MOVE, event: "palms" },
      {
        contacts: [...HANDS, { part: "leftFoot", kind: "bear", step: true }, FEET[1]!],
        prefer: MAT_POSES.plank,
        duration: MOVE,
        event: "stepBack",
      },
      {
        contacts: [...HANDS, FEET[0]!, { part: "rightFoot", kind: "bear", step: true }],
        prefer: MAT_POSES.plank,
        duration: MOVE,
        event: "plank",
      },
    ];
  }

  /**
   * Repeat the push-up from the front support: lower to `bottom<i>`, press
   * to `top<i>`, one-based.
   *
   * @param count Whole repetitions.
   */
  export function pushUps(count: number): IAutoMovieMotionHumanSupport.IStance[] {
    return Array.from({ length: count }, (_, i: number) => [
      {
        contacts: FRONT,
        prefer: MAT_POSES.bottom,
        duration: MOVE,
        event: `bottom${i + 1}`,
      },
      {
        contacts: FRONT,
        prefer: MAT_POSES.plank,
        duration: MOVE,
        event: `top${i + 1}`,
      },
    ]).flat();
  }

  /**
   * Hold the front support still to `held`.
   *
   * @param hold Seconds held.
   */
  export function hold(hold: number): IAutoMovieMotionHumanSupport.IStance[] {
    return [{ contacts: FRONT, prefer: MAT_POSES.plank, duration: hold, event: "held" }];
  }

  /**
   * Rise from the front support: step each foot in to the crouch, then
   * stand with the palms let go. Arrives at `stood`.
   */
  export function rise(): IAutoMovieMotionHumanSupport.IStance[] {
    return [
      {
        contacts: [...HANDS, { part: "leftFoot", kind: "bear", step: true }, FEET[1]!],
        prefer: MAT_POSES.crouch,
        duration: MOVE,
        event: "stepIn",
      },
      {
        contacts: [...HANDS, FEET[0]!, { part: "rightFoot", kind: "bear", step: true }],
        prefer: MAT_POSES.crouch,
        duration: MOVE,
        event: "crouched",
      },
      {
        contacts: FEET,
        prefer: MAT_POSES.stood,
        free: ["leftHand", "rightHand"],
        duration: MOVE,
        event: "stood",
      },
    ];
  }
}
