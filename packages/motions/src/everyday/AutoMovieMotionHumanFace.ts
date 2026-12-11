import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFanSelfHeld,
  IAutoMovieMotionHumanHandToFace,
  IAutoMovieMotionHumanLexiconHabitParams,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanReach } from "../authoring/AutoMovieMotionHumanReach";
import { checkWatch as prepareCheckWatch } from "../internal/face-gestures/checkWatch";
import { faceContactParams } from "../internal/face-gestures/faceContactParams";
import { HABIT_ROWS } from "../internal/face-gestures/hand-to-face-rows/HABIT_ROWS";
import { prepareRubEyes } from "../internal/face-gestures/prepareRubEyes";
import { handToFace } from "../internal/held-prop/handToFace";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanEveryday } from "./AutoMovieMotionHumanEveryday";

/** Everyday action templates for bringing a hand or held prop to the face. */
export namespace AutoMovieMotionHumanFace {
  /** A saved fingertip touch, palm cover or wipe with a free hand. */
  export interface IHandContact {
    /** The hand's action. */
    type: "touch" | "cover" | "wipe";
    /** The region it touches. */
    region: AutoMovieHumanoidRegion;
  }

  /** A saved drink or phone call with a held or implied prop. */
  export interface IPropContact {
    /** The presentation. */
    type: "drink" | "phone";
    /** The prop already held, omitted for a mime. */
    prop?: string;
  }

  /** Earlier face-contact occurrences and their dwell. */
  export interface IHandToFace {
    /** The saved contact selection. */
    contact: IHandContact | IPropContact;
    /** The acting hand, or the right hand for an unheld contact when absent. */
    hand?: AutoMovieHumanSide;
    /** Seconds at the target, or the selected contact's dwell when absent. */
    hold?: number;
  }

  /**
   * Bring up the left wrist to read a watch and return the arm after the hold.
   *
   * @param context The occurrence and its entry posture.
   * @returns The prepared glance with its `atWatch` event.
   */
  export function checkWatch(
    context: IAutoMovieMotionHumanActionContext,
  ): IAutoMovieMotionHumanPrepared {
    return prepareCheckWatch(context);
  }

  /**
   * Rub across the nose bridge twice before lowering the hand.
   *
   * @param context The occurrence and its entry posture.
   * @returns The prepared fingertip approach, repetitions and release.
   */
  export function rubEyes(
    context: IAutoMovieMotionHumanActionContext,
  ): IAutoMovieMotionHumanPrepared {
    return prepareRubEyes(context);
  }

  /**
   * Bring a hand, an implied tool, or a held prop to the face for a daily task.
   *
   * Each row fixes its face region and stroke, with a named arrival at
   * `ready` and `taskEnd` at `strokeEnd`. Cuts to standing, walking,
   * gesturing and setting the prop down open at `relax`.
   *
   * A free hand defaults to the performer's dominant side. A held prop
   * keeps its existing custody and presents its working site to the face.
   * Saved contact selections retain their `contact` and `release` cues.
   *
   * @param context The occurrence and its authored task and hold.
   * @returns The prepared task, with the row's named contact as decisive.
   * @throws {AutoMovieMotionHumanRefusal} For an unavailable hand, an
   *   unsupported grip or working point, or an infeasible reach.
   * @mechanics delegated
   */
  export function handToFace(
    context: IAutoMovieMotionHumanActionContext<
      IAutoMovieMotionHumanHandToFace.IParams | IHandToFace
    >,
  ): IAutoMovieMotionHumanPrepared {
    const params: IAutoMovieMotionHumanHandToFace.IParams | IHandToFace = context.params;
    const saved: boolean = "contact" in params;
    const { end, decisive, part } = AutoMovieMotionHumanReach.prepareFaceTask({
      ...context,
      params: "contact" in params ? faceContactParams(context.body, params) : params,
    });
    const cues: IAutoMovieMotionEvent[] = saved
      ? part.events.flatMap(
          ({ name, time }: IAutoMovieMotionEvent): IAutoMovieMotionEvent[] =>
            name === "ready"
              ? [{ name: "contact", time }]
              : name === "relax"
                ? [{ name: "release", time }]
                : [],
        )
      : [];
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases: { end, events: () => cues },
      base: part,
      parts: [],
      family: handToFace.name,
      decisive: saved ? "contact" : decisive,
      interrupts: handToFace.interrupts,
      overlay: handToFace.overlay,
    });
  }

  /**
   * Raise a held or implied phone into reading position, then lower it.
   *
   * @param context The occurrence with the phone, acting hand and optional dwell.
   * @returns The reading task with `atSheet` at the viewing pose.
   * @mechanics delegated
   */
  export function checkPhone(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconHabitParams["checkPhone"]>,
  ): IAutoMovieMotionHumanPrepared {
    return handToFace({
      ...context,
      params: { point: "screen", ...context.params, kind: "read" },
    });
  }

  /**
   * Bring a held camera to the viewfinder and steady its second handle.
   *
   * Take the camera by `grip`, with `screen` presented across the nose bridge.
   * The camera turns its lens to the authored framing target on entry.
   *
   * @param context The held camera, framing target and optional dwell.
   * @returns The viewfinder task with `atViewfinder` at first arrival and `stroke` after the support hand arrives.
   * @mechanics delegated
   */
  export function photograph(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconHabitParams["photograph"]>,
  ): IAutoMovieMotionHumanPrepared {
    const { target, ...params } = context.params;
    return handToFace({
      ...context,
      params: {
        ...params,
        kind: { type: "row", row: HABIT_ROWS.photograph },
        point: "screen",
        grasp: { handle: "grip", line: "across" },
        other: "support",
        aim: { site: "lens", target },
      },
    });
  }

  /**
   * Present a held or implied phone at eye level for a selfie.
   *
   * The screen faces the performer at the acting arm's length.
   * `atCamera` marks arrival.
   *
   * @param context The occurrence with the phone, acting hand and optional dwell.
   * @returns The prepared camera presentation and return.
   * @mechanics delegated
   */
  export function selfie(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconHabitParams["selfie"]>,
  ): IAutoMovieMotionHumanPrepared {
    return handToFace({
      ...context,
      params: {
        ...context.params,
        kind: { type: "row", row: HABIT_ROWS.selfie },
      },
    });
  }

  /**
   * Bring the cigarette's mouthpiece to the lips, then return the hand.
   *
   * The seeded dwell ranges from the Pennsylvania study's 1.6 s mean to the
   * rounded 2.1 s mean of the roll-your-own arm of NCT04844762.
   *
   * @param context The occurrence with a held cigarette or an implied prop.
   * @returns The task with a fixed `atMouth` cue preceding the dwell.
   * @see https://pmc.ncbi.nlm.nih.gov/articles/PMC6348467/
   * @see https://clinicaltrials.gov/study/NCT04844762?tab=results
   * @mechanics delegated
   */
  export function smoke(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconHabitParams["smoke"]>,
  ): IAutoMovieMotionHumanPrepared {
    return handToFace({
      ...context,
      params: {
        ...context.params,
        kind: { type: "row", row: HABIT_ROWS.smoke },
        hold: {
          type: "range",
          between: { minimumDuration: 1.6, maximumDuration: 2.1 },
        },
      },
    });
  }

  /**
   * Bring a held or implied lighter toward the end of an implied cigarette.
   *
   * `atFlame` is a staging cue at the point ahead of the lips. It carries no
   * body contact and no change to the prop.
   *
   * @param context The occurrence with the lighter or free hand and optional dwell.
   * @returns The prepared approach and return.
   * @mechanics delegated
   */
  export function lightCigarette(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconHabitParams["lightCigarette"]>,
  ): IAutoMovieMotionHumanPrepared {
    return handToFace({
      ...context,
      params: {
        ...context.params,
        kind: { type: "row", row: HABIT_ROWS.lightCigarette },
      },
    });
  }

  /**
   * Draw a held lipstick's working point or an implied tip across the lips.
   *
   * @param context The occurrence with the acting hand and optional prop.
   * @returns The task with the `atMouth` cue followed by its stroke.
   * @mechanics delegated
   */
  export function applyLipstick(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconHabitParams["applyLipstick"]>,
  ): IAutoMovieMotionHumanPrepared {
    return handToFace({
      ...context,
      params: {
        ...context.params,
        kind: { type: "row", row: HABIT_ROWS.applyLipstick },
      },
    });
  }

  /**
   * Stroke both cheeks twice with open palms.
   *
   * @param context The occurrence with two free hands.
   * @returns The paired contact task with `atFace` at arrival.
   * @mechanics delegated
   */
  export function applyCream(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconHabitParams["applyCream"]>,
  ): IAutoMovieMotionHumanPrepared {
    return handToFace({
      ...context,
      params: {
        ...context.params,
        kind: { type: "row", row: HABIT_ROWS.applyCream },
      },
    });
  }

  /**
   * Bow the head to meet a tissue or a miming palm, then lower the hand.
   *
   * @param context The acting hand, authored bow and optional held tissue.
   * @returns The task with `atNose` marking arrival.
   * @mechanics delegated
   */
  export function blowNose(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconHabitParams["blowNose"]>,
  ): IAutoMovieMotionHumanPrepared {
    const { head, ...params } = context.params;
    return handToFace({
      ...context,
      params: {
        ...params,
        kind: {
          type: "row",
          row: {
            ...HABIT_ROWS.blowNose,
            head: AutoMovieMotionHumanRefusal.Bound.above("head", head, 0, "deg"),
          },
        },
      },
    });
  }

  /**
   * Fan beside the face with six beats of a hand or held fan.
   *
   * A free hand uses the wave stroke. A held fan's authored working point
   * moves outside the cheek and remains in its entry grip.
   *
   * @param context The occurrence with one free hand or the held fan and its clearance.
   * @returns The prepared gesture or prop stroke.
   * @throws {AutoMovieMotionHumanRefusal} For nonpositive clearance, an unheld fan or an infeasible arm fit.
   * @mechanics delegated
   */
  export function fanSelf(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLexiconHabitParams["fanSelf"]>,
  ): IAutoMovieMotionHumanPrepared {
    if ("prop" in context.params) {
      const { distance, ...held }: IAutoMovieMotionHumanFanSelfHeld = context.params;
      const outward: number = AutoMovieMotionHumanRefusal.Bound.above(
        "distance",
        distance,
        0,
        "m",
      );
      return handToFace({
        ...context,
        params: {
          ...held,
          kind: {
            type: "row",
            row: {
              region: "cheekRight",
              outward,
              effector: { surface: "grip", shape: "relaxed" },
              kind: "rub",
              count: 6,
              hold: 0,
              tangent: "up",
              head: 0,
              at: "atFan",
            },
          },
        },
      });
    }
    return AutoMovieMotionHumanEveryday.gesture({
      ...context,
      params: { ...context.params, kind: "wave", count: 6 },
    });
  }
}
