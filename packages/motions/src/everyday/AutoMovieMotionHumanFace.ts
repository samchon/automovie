import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import { planHandToFace } from "../internal/human-gesture/planHandToFace";
import { checkWatch as prepareCheckWatch } from "../internal/face-gestures/checkWatch";
import { prepareRubEyes } from "../internal/face-gestures/prepareRubEyes";

/** Everyday action templates for bringing a hand or held prop to the face. */
export namespace AutoMovieMotionHumanFace {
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

  /** A fingertip touch, palm cover or single wipe with a free hand. */
  export interface IHandContact {
    /** The hand's action at the face. */
    type: "touch" | "cover" | "wipe";

    /** The face region under the fingertip or palm. */
    region: AutoMovieHumanoidRegion;
  }

  /** A drink or phone call with a held or implied prop. */
  export interface IPropContact {
    /** How to present the prop. */
    type: "drink" | "phone";

    /** The prop already in the hand. Omit to mime with a free hand. */
    prop?: string;
  }

  /** The contact, acting hand and optional dwell of a hand-to-face act. */
  export interface IHandToFace {
    /** The hand action or the held prop to present. */
    contact: IHandContact | IPropContact;

    /** Right for bare contact or mime. With a prop, use its holding hand. */
    hand?: AutoMovieHumanSide;

    /**
     * Seconds at the face. Defaults to 1 for touch, 1.2 for cover, 0.6 for
     * wipe, 1.71 for drink and 3 for phone. A wipe needs a positive interval.
     */
    hold?: number;
  }

  /**
   * Touch, cover or wipe the face, drink from a held vessel or raise a phone.
   *
   * `contact` marks arrival and `release` begins the return to the entry
   * pose. A phone presents its `screen` site to the ear on the holding side.
   * A held drink presents its rim to the mouth with the grip taken for that
   * use. The hand keeps the same grip through the return and beyond the act.
   * Without a prop the free hand mimes the same presentation.
   * Cuts to `stand`, `walk`, `gesture` or `putDown` open at `release`.
   *
   * The drink uses Alt Murphy et al. (2006), Table 2: 1.15 s to bring the
   * held glass forward, 1.71 s to drink and 1.77 s to bring it back. The
   * other timings are provisional. Skill and seed leave the cues fixed.
   *
   * @param context The occurrence with its face act and entry custody.
   * @returns The prepared act, with `contact` as its decisive event.
   * @throws {AutoMovieMotionHumanRefusal} `affordance` on `hand` for an
   *   occupied bare hand, or on `prop` for missing custody, site or use.
   *   `reach` for an incompatible region or infeasible reach. `parameter`
   *   for a negative dwell or a wipe with zero dwell.
   * @see https://doi.org/10.1186/1743-0003-3-18
   * @mechanics delegated
   */
  export function handToFace(
    context: IAutoMovieMotionHumanActionContext<IHandToFace>,
  ): IAutoMovieMotionHumanPrepared {
    return planHandToFace(context);
  }
}
