import type { IAutoMovieMotionHumanEntryState } from "./IAutoMovieMotionHumanEntryState";
import type { IAutoMovieMotionHumanSeated } from "./IAutoMovieMotionHumanSeated";

/**
 * What carries a body: the base axis of the grammar. A person stands, sits on a
 * seat, kneels, crouches, lies, leans on something or hangs from it, and every
 * act that leaves the root and the legs alone is performed on the base it is
 * entered on.
 *
 * An action that changes the base (sitting down, rising, kneeling, lying down,
 * mounting) declares the base it ends on in its plan
 * (`IAutoMovieMotionHumanActionPlan.base`). The performance passes it on as the
 * next action's entry (`IAutoMovieMotionHumanEntryState.base`) and keeps
 * passing it through every action that declares none, so a drink taken seated,
 * and the rise after it, still read the seat that was sat on.
 *
 * A seat that moves (a saddle, a vehicle's seat) is a seated base whose support
 * is the moving prop; the seat record is then where the seat was when it was
 * sat on.
 */
export type IAutoMovieMotionHumanBase =
  | IAutoMovieMotionHumanBase.ISeated
  | IAutoMovieMotionHumanBase.IPlain;

/**
 * Companion types, the kinds as data and the passing-on rule of
 * {@link HumanBase}.
 */
export namespace IAutoMovieMotionHumanBase {
  /** A body seated on something. */
  export interface ISeated {
    /** The discriminator. */
    kind: "seated";

    /**
     * The seat sat on, as the action that sat down declared it. Absent when the
     * body is seated by an action that declares no base, which only its seat
     * contact shows.
     */
    seat?: IAutoMovieMotionHumanBase.ISeat;
  }

  /**
   * A seat in the world, as the sitting actions take one: enough for the action
   * that leaves it to know its height, its heading, which way off it is free
   * and where the sitter's feet and hands rest and hold. It is the sitting
   * actions' own seat record (`IAutoMovieMotionHumanSeated.ISeat`) narrowed to
   * those fields, so the two read the same.
   */
  export type ISeat = Pick<
    IAutoMovieMotionHumanSeated.ISeat,
    | "at"
    | "yaw"
    | "depth"
    | "workingSeat"
    | "back"
    | "astride"
    | "mount"
    | "footrests"
    | "armrests"
    | "handholds"
  >;

  /** A body on any other base. */
  export interface IPlain {
    /** The discriminator. */
    kind: Exclude<IAutoMovieMotionHumanBase.Kind, "seated">;
  }

  /** One base kind. */
  export type Kind = (readonly [
    "standing",
    "seated",
    "kneeling",
    "crouched",
    "lying",
    "leaning",
    "hanging",
    "airborne",
    "immersed",
  ])[number];

  /**
   * The base a body is on as it leaves an action at a share of it. Input props
   * of HumanBase.after. The action's declared base, the base it was entered on,
   * the supports open at the instant and the share of the action reached.
   */
  export type IAfterProps = {
    /**
     * Action's declared ending base; undefined leaves support-derived
     * classification in charge.
     */
    declared: IAutoMovieMotionHumanBase | undefined;
    /**
     * Base held on entry, available when the current supports do not determine
     * a replacement.
     */
    entered: IAutoMovieMotionHumanBase;
    /** Borrowed supports open at the sampled instant. */
    supports: readonly IAutoMovieMotionHumanEntryState.ISupport[];
    /**
     * Action progress; the declared final base takes precedence at share >= 1 -
     * 1e-9.
     */
    share: number;
  };
}
