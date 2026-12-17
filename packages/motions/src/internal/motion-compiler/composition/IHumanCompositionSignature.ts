import type {
  IAutoMovieMotionHumanBaseFailure,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPart,
} from "@automovie/interface";

/** A local producer in execution order. Timing occupies zero, followed by any early row and support. */
export interface IHumanCompositionSignature {
  /** The operation selected by its owning human law. */
  readonly type: "sequence" | "agreed" | "input" | "inputs" | "summary" | "clock" | Exclude<IAutoMovieMotionHumanPart["type"], "input">
    | IAutoMovieMotionHumanOperand["type"] | "each" | "tail" | "compose";

  /** One row's operation order. Its results are published after the fixed slots. */
  readonly operations?: readonly IAutoMovieMotionHumanOperand["type"][];

  /** Retain the support prefix on refusal and gate the entire continuation. */
  readonly supported?: true;

  /** Terminal clock projection after admission of the support. */
  readonly phaseEvents?: "omit" | "bound";

  /** A refusal here ends the ordered prefix before final policy reads. */
  readonly stopOnRefusal?: true;

  /** Return a refused first turn before publishing any posture. */
  readonly abortOnRefusal?: true;

  /** Read accumulated defaults only at final publication. */
  readonly bindBaseDefaults?: true;

  /** Bind the terminal posture after entry or successful support. */
  readonly bindEnds?: true;

  /** Skip the hand layer when the reached sequence has no digit keys. */
  readonly skipEmpty?: true;

  /** Last opening outcome to admit together before entering the suffix. */
  readonly independentPrefix?: number;

  /** Whether prerequisite findings follow computation or first publication. */
  readonly stageWarnings?: "evaluation" | "publication";

  /** A failed base stops the remaining commands and projects its clock. */
  readonly onBaseFailure?: IAutoMovieMotionHumanBaseFailure;

  /** Ordered local value dependencies. A slot consumes its producer by identity. */
  readonly operands: readonly number[];

  /**
   * A preceding observable operation, including one that could have thrown.
   *
   * @type int64
   * @minimum 0
   * @maximum 9007199254740991
   */
  readonly previous?: number;

  /** The earlier values layered for this prerequisite only. */
  readonly over?: readonly number[];

  /** A successful prerequisite extends the context for subsequent operations. */
  readonly extend?: readonly number[];
  /** Suppress events on this successful reference only. */
  readonly events?: "omit";

  /** Earlier outcomes whose success is required without adding a layer. */
  readonly requires?: readonly number[];

  /** A layered operation also requires success of every operand after the clock. */
  readonly guard: "entry" | "timed" | "over" | "stage";

  /**
   * A clock, operand or prepared part index in this occurrence's live environment.
   *
   * @type int64
   * @minimum 0
   * @maximum 9007199254740991
   */
  readonly index?: number;

  /**
   * Live context selected before the optional layer is added.
   *
   * @type int64
   * @minimum 0
   * @maximum 9007199254740991
   */
  readonly context?: number;
}
