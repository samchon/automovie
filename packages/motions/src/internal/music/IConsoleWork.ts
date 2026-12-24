import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanGrip,
} from "@automovie/interface";

import type { AutoMovieMotionHumanGroove as Groove } from "../../primitives/human/authoring/dance/AutoMovieMotionHumanGroove";
import type { besides } from "../gesture/besides";
import type { ISungPassage } from "./ISungPassage";

/**
 * What a performer does at a console through one stage of a mix.
 *
 * The hands change places on the first beat, are there from the second beat and leave on
 * the last one. Beats are counted from 1 at the start of the stage, in quarters.
 */
export interface IConsoleWork {
  /** What each hand does; it hangs free when absent. */
  readonly hands?: Readonly<Partial<Record<AutoMovieHumanSide, IConsoleWork.Hand>>>;

  /**
   * How far each joint of the console has gone from where it stood before the mix, by its
   * name. A stage that follows starts from the last key.
   */
  readonly joints?: Readonly<Record<string, readonly IConsoleWork.IKey[]>>;

  /** How the body stands to the console, from its beat `there`, the third when absent, to the last one. */
  readonly body?: Pick<besides.IBody, "angles" | "lean"> & { readonly there?: number };

  /** What moves on the beat, over the moves of the whole mix; nothing more when absent. */
  readonly moves?: readonly Groove.IMove[];
}

/** Companion types of {@link IConsoleWork}. */
export namespace IConsoleWork {
  /**
   * A control of the console, or a part of another prop, in the hand; a place the palm lies
   * on; or the places of a free palm on each half beat, read over and over, from its own
   * shoulder in forearm lengths outward, up and ahead.
   */
  export type Hand =
    | {
      readonly site: string;
      readonly prop?: string;

      /**
       * What the hand brings the prop to by its site `via`, from the third beat to half a
       * beat before the last, such as a cup to an ear; it stays where it is when absent.
       */
      readonly lifted?: { readonly via: string; readonly to: IAutoMovieMotionFrameTarget };

      /** Where the prop is put down again on the last beat; where the hand opens when absent. */
      readonly place?: IAutoMovieMotionHumanGrip.IPlace;
    }
    | { readonly touch: IAutoMovieMotionFrameTarget }
    | { readonly palms: readonly ISungPassage["palm"][] };

  /** Where a joint is on a beat. */
  export interface IKey {
    /**
     * @minimum 1
     * @multipleOf 0.25
     */
    readonly beat: number;

    /** Degrees of a turn or metres of a slide. */
    readonly travel: number;

    /** Whether it stops there; it passes without slowing when absent. */
    readonly stop?: boolean;
  }
}
