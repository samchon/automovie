import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionHumanSideRule } from "../../../command/IAutoMovieMotionHumanSideRule";
import type { IAutoMovieMotionFrameTarget } from "../../../frame/IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionManner } from "../../../profile/IAutoMovieMotionManner";
import type { IAutoMovieMotionTarget } from "../../../target/IAutoMovieMotionTarget";
import type { IAutoMovieMotionTargetShadow } from "../../../target/IAutoMovieMotionTargetShadow";
import type { AutoMovieMotionHumanActionKey } from "../../action/AutoMovieMotionHumanActionKey";
import type { IAutoMovieMotionHumanVariation } from "../../authoring/IAutoMovieMotionHumanVariation";
import type { IAutoMovieMotionHumanPhases } from "../../timing/IAutoMovieMotionHumanPhases";

/**
 * The fighting stance and the gloves held at the guard.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanGuard {
  /**
   * The sporting guard shape. Boxing carries the gloves close to the jaw.
   * Kickboxing uses the open glove carriage.
   */
  export type Style = "boxing" | "kickboxing";

  /**
   * Gloves held at the guard over a window, riding the head as it moves.
   *
   * @template Instant The instants of the enclosing clock.
   */
  export interface IHold<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The instant the gloves start to take the guard. */
    start: Instant;

    /** The instant the gloves arrive at the guard; `start` when absent. */
    ready?: Instant;

    /** The instant they leave it. */
    end: Instant;

    /** Which hand leads; the entered stance's lead when absent. */
    lead?: AutoMovieHumanSide;

    /** The glove carriage; the open guard when absent. */
    style?: Style;

    /** The one hand that holds the guard, by its place or side; both when absent. */
    hand?: "lead" | "rear" | AutoMovieHumanSide;
  }

  /**
   * The fighting stance taken and held.
   *
   * @template Instant The instants of the enclosing clock.
   */
  export interface ITake<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The instant the rear foot leaves for its place. */
    start: Instant;

    /** The instant the rear foot stands and the lead foot leaves. */
    time: Instant;

    /** The instant the stance is set. */
    end: Instant;

    /** The instant the stance is held until. */
    holdEnd: Instant;

    /** Which side leads; the entered stance's lead when absent. */
    lead?: AutoMovieHumanSide;

    /** What the stance's line faces; the entered line when absent. */
    facing?: IAutoMovieMotionFrameTarget;
  }

  /** How long a blow takes to its contact, alone or in a combination. */
  export interface IDelivery {
    /** The family whose blow before this one sets the interval. */
    family: AutoMovieMotionHumanActionKey;

    /** The event of that blow's contact. */
    contact: string;

    /** The striking hand. */
    side: IAutoMovieMotionHumanSideRule;

    /** A lone blow's delivery, seconds. */
    lone: IAutoMovieMotionHumanVariation.IRange;

    /** The seconds between two contacts, by the hands that make them. */
    intervals: IIntervals;

    /** The shortest delivery a combination leaves, seconds. */
    least: number;

    /** The share of the delivery this phase takes; the whole when absent. */
    share?: number;
  }

  /** The seconds between two blows' contacts, by the hands that throw them. */
  export interface IIntervals {
    /** The same hand twice. */
    same: IAutoMovieMotionHumanVariation.IRange;

    /** The two hands in turn. */
    alternating: IAutoMovieMotionHumanVariation.IRange;
  }

  /** Parameters. */
  export interface IParams {
    /**
     * How long the guard is taken and held, seconds; 1 when absent. The stance
     * takes 0.6 s to set.
     *
     * @minimum 0.6
     */
    duration?: number;

    /** Which side leads; the entry's leading side when absent. */
    stance?: "orthodox" | "southpaw";

    /**
     * Sport's glove carriage: `boxing` close to the jaw, `kickboxing` the more
     * open guard. The open guard when absent.
     */
    style?: Style;

    /** What to face; the entry's line when absent. */
    facing?: IAutoMovieMotionTarget;

    /**
     * How it is performed (`IAutoMovieMotionManner`): its effort, intensity,
     * pace and variation; neutral when absent.
     */
    manner?: IAutoMovieMotionManner;
  }

  /** The virtual opponent a strike at no target aims at. */
  export type IOpponent = Omit<IAutoMovieMotionTargetShadow, "kind">;
}
