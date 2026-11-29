import type { IAutoMovieMotionFrameTarget } from "./IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionHumanEntryState } from "./IAutoMovieMotionHumanEntryState";
import type { IAutoMovieMotionHumanPhases } from "./IAutoMovieMotionHumanPhases";
import type { IAutoMovieMotionHumanPosture } from "./IAutoMovieMotionHumanPosture";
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
  /**
   * What a base command builds a base over: the act's phases, whose duration
   * the base lasts (`AutoMovieMotionHumanBase`).
   *
   * @template Instant The instants the phases name.
   */
  export interface IProps<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > {
    /** The act's phases; the base lasts their duration. */
    phases: IAutoMovieMotionHumanPhases<Instant>;
  }

  /** The carrying site, on any entity. */
    site: IAutoMovieMotionFrameTarget.ISite;

    /**
     * How the body rests on the site, the support its contact window records:
     * the seat bones (`seat`, astride or not) or the feet (`stand`).
     */
    posture: "seat" | "stand";

    /**
     * The share of the inverted-pendulum balance angle `atan(a_h / g)` the
     * trunk leans by against the site's horizontal acceleration, in [0, 1]: 0
     * rides rigidly, 1 leans fully. The law states it with its source.
     */
    share: number;
  }

  /**
   * A whole posture reached over a window, in a frame that may move: a body
   * draped over a saddle, a carried body lifted over its carrier
   * (`AutoMovieMotionHumanBase.settle`).
   *
   * @template Instant The instants the phases name.
   */
  export interface ISettle<
    Instant extends string = IAutoMovieMotionHumanPhases.Instant,
  > extends IProps<Instant> {
    /**
     * The posture to reach, expressed in `frame`: its root in the frame's
     * metres, and its yaw, pitch and roll composed after the frame's rotation.
     */
    posture: IAutoMovieMotionHumanPosture;

    /**
     * The frame the posture is expressed in, read at every second (a site on a
     * moving entity follows it).
     */
    frame: IAutoMovieMotionFrameTarget;

    /**
     * Points the root passes through on the way, in order, each read at its own
     * knot second (the knots split the window evenly); a straight minimum-jerk
     * path when absent.
     */
    via?: readonly IAutoMovieMotionFrameTarget[];

    /** The instant the body leaves the entry posture. */
    from: Instant;

    /** The instant the body holds the posture, after which it follows the frame. */
    to: Instant;
  }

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
