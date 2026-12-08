import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLexiconHabitParams,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { prepareHabit } from "../internal/habit/prepareHabit";
import { AutoMovieMotionHumanEveryday } from "./AutoMovieMotionHumanEveryday";

/**
 * Habit templates: small hand-to-face acts with a held device, a cigarette or
 * for grooming, each a row of `AutoMovieMotionHumanBase.handToFace`, and
 * fanning oneself, a row of `AutoMovieMotionHumanEveryday.gesture`.
 */
export namespace AutoMovieMotionHumanHabit {
  /**
   * Look at a held screen, a phone read at the reading distance.
   *
   * The `read` task: the screen held 36.2 cm before the eyes on the line
   * pitched down by the head's 35 degree flexion and 15 degrees of the eyes
   * (Bababekova et al. 2011; Lee et al. 2015), for the task's 3 s when no
   * `hold` is given. With `prop`, the held phone's `screen` faces the eyes.
   *
   * Events: the phrase instants and `atSheet`, decisive.
   *
   * @param context The standing performer, the hand, the hold and the phone.
   * @returns The prepared look.
   * @throws {AutoMovieMotionHumanRefusal} As `AutoMovieMotionHumanBase.handToFace`.
   * @mechanics delegated
   */
  export function checkPhone(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconHabitParams["checkPhone"]>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareHabit(context, {
      task: { ...context.params, kind: "read" },
      at: "atSheet",
    });
  }

  /**
   * Draw on a cigarette: held at the lips for a puff's length.
   *
   * The puff lasts between 1.6 and 2.1 s, drawn by the seed (mean puff
   * durations of the Pennsylvania Adult Smoking Study and NCT04844762), the
   * head level, between fingers that point up and back at the mouth with the
   * palm toward the chin; the cigarette's end stands 0.15 of a hand off the
   * fingertips' pads (provisional). With `prop`, the held cigarette's `mouth`
   * end meets the lips.
   *
   * Events: the phrase instants and `atLips`, decisive.
   *
   * @param context The standing performer, the hand and the cigarette.
   * @returns The prepared puff.
   * @throws {AutoMovieMotionHumanRefusal} As `AutoMovieMotionHumanBase.handToFace`.
   * @mechanics delegated
   */
  export function smoke(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconHabitParams["smoke"]>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareHabit(context, {
      task: {
        ...context.params,
        kind: {
          type: "row",
          row: {
            region: "mouth",
            effector: {
              surface: "indexTip",
              shape: "relaxed",
              tool: { palm: 0.15 },
              facing: { fingers: 1, palm: 1 },
              along: { fingers: 1, palm: -1 },
            },
            kind: "hold",
            count: 1,
            hold: 1,
            tangent: "up",
            point: "mouth",
            head: 0,
            at: "atLips",
          },
        },
        hold: { type: "range", between: { minimumDuration: 1.6, maximumDuration: 2.1 } },
      },
      at: "atLips",
    });
  }

  /**
   * Light a cigarette: a flame brought to the cigarette's end before the
   * lips, the head bowed 10 degrees to it, held 0.8 s (provisional; one hand,
   * the cupping hand is not placed).
   *
   * Events: the phrase instants and `atLips`, decisive.
   *
   * @param context The standing performer, the hand and the lighter.
   * @returns The prepared light.
   * @throws {AutoMovieMotionHumanRefusal} As `AutoMovieMotionHumanBase.handToFace`.
   * @mechanics delegated
   */
  export function lightCigarette(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconHabitParams["lightCigarette"]>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareHabit(context, {
      task: {
        ...context.params,
        kind: {
          type: "row",
          row: {
            region: "mouth",
            effector: {
              surface: "grip",
              shape: "fist",
              tool: { thumb: 0.5 },
              facing: "thumb",
              along: "palm",
            },
            kind: "hold",
            count: 1,
            hold: 0.8,
            tangent: "up",
            head: 10,
            at: "atLips",
          },
        },
      },
      at: "atLips",
    });
  }

  /**
   * Take a photograph through a held camera's viewfinder.
   *
   * The right hand took the camera up by its `grip` for this use; the back of
   * the camera comes to the bridge of the nose as that grasp presents it, and
   * the left hand takes its `support` end, the device archetype's compact
   * camera declaring all three. Held 1.5 s (provisional). Without the camera
   * in hand the act is refused.
   *
   * Events: the phrase instants and `atEye`, decisive.
   *
   * @param context The standing performer, the hand and the camera.
   * @returns The prepared photograph.
   * @throws {AutoMovieMotionHumanRefusal} As `AutoMovieMotionHumanBase.handToFace`.
   * @mechanics delegated
   */
  export function photograph(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconHabitParams["photograph"]>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareHabit(context, {
      task: {
        ...context.params,
        point: "screen",
        grasp: { handle: "grip", line: "across" },
        other: "support",
        kind: {
          type: "row",
          row: {
            region: "noseBridge",
            other: "noseBridge",
            effector: {
              surface: "grip",
              shape: "fist",
              tool: { palm: 0.4, fingers: -0.2 },
              facing: "-fingers",
              along: "thumb",
            },
            kind: "hold",
            count: 1,
            hold: 1.5,
            tangent: "up",
            head: 0,
            at: "atEye",
          },
        },
      },
      at: "atEye",
    });
  }

  /**
   * Take a selfie: a phone held out before the eyes at the elbow-bent
   * convention of about 30 cm, the head level, held 1.5 s (provisional).
   *
   * Events: the phrase instants and `shutter`, decisive.
   *
   * @param context The standing performer, the hand and the phone.
   * @returns The prepared selfie.
   * @throws {AutoMovieMotionHumanRefusal} As `AutoMovieMotionHumanBase.handToFace`.
   * @mechanics delegated
   */
  export function selfie(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconHabitParams["selfie"]>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareHabit(context, {
      task: {
        ...context.params,
        kind: {
          type: "row",
          row: {
            region: null,
            effector: {
              surface: "grip",
              shape: "fist",
              tool: { thumb: 0.3 },
              facing: "-palm",
              along: "thumb",
            },
            kind: "hold",
            count: 1,
            hold: 1.5,
            tangent: "up",
            head: 0,
            at: "shutter",
          },
        },
      },
      at: "shutter",
    });
  }

  /**
   * Draw lipstick or balm across the lips: two strokes across the mouth with
   * the stick's tip, 0.3 of a hand off the thumb, the head level, each 0.2 s
   * at the lips (provisional).
   *
   * Events: the phrase instants and `atLips`, decisive.
   *
   * @param context The standing performer, the hand and the stick.
   * @returns The prepared strokes.
   * @throws {AutoMovieMotionHumanRefusal} As `AutoMovieMotionHumanBase.handToFace`.
   * @mechanics delegated
   */
  export function applyLipstick(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconHabitParams["applyLipstick"]>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareHabit(context, {
      task: {
        ...context.params,
        kind: {
          type: "row",
          row: {
            region: "mouth",
            effector: {
              surface: "grip",
              shape: "fist",
              tool: { thumb: 0.3 },
              facing: "thumb",
              along: "palm",
            },
            kind: "rub",
            count: 2,
            hold: 0.2,
            tangent: "across",
            head: 0,
            at: "atLips",
          },
        },
      },
      at: "atLips",
    });
  }

  /**
   * Rub tired eyes: the fingertips rubbed twice across the bridge of the nose
   * by the eyes, the head bowed 10 degrees, each 0.2 s there (provisional).
   *
   * Events: the phrase instants and `atEyes`, decisive.
   *
   * @param context The standing performer and the hand.
   * @returns The prepared rub.
   * @throws {AutoMovieMotionHumanRefusal} As `AutoMovieMotionHumanBase.handToFace`.
   * @mechanics delegated
   */
  export function rubEyes(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconHabitParams["rubEyes"]>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareHabit(context, {
      task: {
        ...context.params,
        kind: {
          type: "row",
          row: {
            region: "noseBridge",
            effector: { surface: "indexTip", shape: "flat" },
            kind: "rub",
            count: 2,
            hold: 0.2,
            tangent: "across",
            head: 10,
            at: "atEyes",
          },
        },
      },
      at: "atEyes",
    });
  }

  /**
   * Blow the nose: the flat palm, as with a tissue, held over the nose with
   * the head bowed 10 degrees, for 1 s (provisional).
   *
   * Events: the phrase instants and `atNose`, decisive.
   *
   * @param context The standing performer, the hand and the tissue.
   * @returns The prepared blow.
   * @throws {AutoMovieMotionHumanRefusal} As `AutoMovieMotionHumanBase.handToFace`.
   * @mechanics delegated
   */
  export function blowNose(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconHabitParams["blowNose"]>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareHabit(context, {
      task: {
        ...context.params,
        kind: {
          type: "row",
          row: {
            region: "nose",
            effector: { surface: "palm", shape: "flat" },
            kind: "hold",
            count: 1,
            hold: 1,
            tangent: "up",
            head: 10,
            at: "atNose",
          },
        },
      },
      at: "atNose",
    });
  }

  /**
   * Rub cream on the face: the `washFace` task with both palms, twice up the
   * cheeks.
   *
   * Events: the phrase instants and `atFace`, decisive.
   *
   * @param context The standing performer and the hand.
   * @returns The prepared rub.
   * @throws {AutoMovieMotionHumanRefusal} As `AutoMovieMotionHumanBase.handToFace`.
   * @mechanics delegated
   */
  export function applyCream(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconHabitParams["applyCream"]>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareHabit(context, {
      task: { ...context.params, kind: "washFace", count: 2 },
      at: "atFace",
    });
  }

  /**
   * Smell a held thing: brought under the nose by its tip, 0.3 of a hand off
   * the thumb, and held 0.6 s with the head bowed 5 degrees (provisional).
   *
   * Events: the phrase instants and `atNose`, decisive.
   *
   * @param context The standing performer, the hand and the held thing.
   * @returns The prepared sniff.
   * @throws {AutoMovieMotionHumanRefusal} As `AutoMovieMotionHumanBase.handToFace`.
   * @mechanics delegated
   */
  export function sniff(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconHabitParams["sniff"]>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareHabit(context, {
      task: {
        ...context.params,
        kind: {
          type: "row",
          row: {
            region: "nose",
            effector: {
              surface: "grip",
              shape: "fist",
              tool: { thumb: 0.3 },
              facing: "thumb",
              along: "palm",
            },
            kind: "hold",
            count: 1,
            hold: 0.6,
            tangent: "up",
            head: 5,
            at: "atNose",
          },
        },
      },
      at: "atNose",
    });
  }

  /**
   * Fan oneself with a hand: the `wave` gesture's six beats beside the face.
   *
   * @param context The performer and the gesture's remaining parameters.
   * @returns The prepared fanning.
   * @throws {AutoMovieMotionHumanRefusal} As `AutoMovieMotionHumanEveryday.gesture`.
   * @mechanics delegated
   */
  export function fanSelf(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconHabitParams["fanSelf"]>,
  ): IAutoMovieMotionHumanPrepared {
    return AutoMovieMotionHumanEveryday.gesture({
      ...context,
      params: { ...context.params, kind: "wave", count: 6 },
    });
  }
}
