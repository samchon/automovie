import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";

/**
 * Bear the body on the admitted contact windows and posture keys.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanPartSupport<
  Instant extends string = string,
> {
  /** Bind the native support operation after timing succeeds. */
  readonly type: "support";

  /** Supply the clock from the enclosing action. */
  readonly props:
    | IAutoMovieMotionHumanPartSupport.IWindows<Instant>
    | IAutoMovieMotionHumanPartSupport.IStances<Instant>;
}

export namespace IAutoMovieMotionHumanPartSupport {
  /** Explicit contact windows on the enclosing clock. */
  export interface IWindows<
    Instant extends string,
  > extends Omit<IAutoMovieMotionHumanBase.ISupport<Instant>, "phases"> {
    readonly stances?: never;
  }

  /** Named changes of support on the enclosing clock, independent of posture keys. */
  export interface IStances<
    Instant extends string,
  > extends Omit<IAutoMovieMotionHumanBase.ISupport<Instant>, "phases" | "contacts"> {
    readonly contacts?: never;
    /**
     * Strictly increasing instants. Entry supports last until the first change.
     * The final set holds through the action end.
     *
     * @minItems 1
     */
    readonly stances: readonly IAutoMovieMotionHumanPartSupport.IStance<Instant>[];
  }

  /** Bearings from one named instant until the next change. */
  export interface IStance<Instant extends string> {
    readonly time: Instant;
    /**
     * An unchanged bearing continuing across adjacent sets stays in contact.
     * Reject conflicting targets for one effector and uncovered non-flight spans.
     */
    readonly contacts: readonly Omit<IAutoMovieMotionHumanBase.ISupportContact<Instant>, "start" | "end">[];
  }
}
