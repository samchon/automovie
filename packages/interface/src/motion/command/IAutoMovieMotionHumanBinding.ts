import type { IAutoMovieMotionHumanAuthoring } from "../human/authoring/IAutoMovieMotionHumanAuthoring";
import type { IAutoMovieMotionHumanDefault } from "../human/authoring/IAutoMovieMotionHumanDefault";
import type { IAutoMovieMotionHumanPreparedCuts } from "../human/performance/IAutoMovieMotionHumanPreparedCuts";
import type { IAutoMovieMotionHumanPhases } from "../human/timing/IAutoMovieMotionHumanPhases";
import type { IAutoMovieMotionHumanAgainst } from "./IAutoMovieMotionHumanAgainst";
import type { IAutoMovieMotionHumanChance } from "./IAutoMovieMotionHumanChance";
import type { IAutoMovieMotionHumanOperand } from "./IAutoMovieMotionHumanOperand";
import type { IAutoMovieMotionHumanSideRule } from "./IAutoMovieMotionHumanSideRule";
import type { IAutoMovieMotionHumanWhenOneFooted } from "./IAutoMovieMotionHumanWhenOneFooted";

/** Inputs supplied when a prepared composition runs for one occurrence. */
export interface IAutoMovieMotionHumanBinding<
  Phase extends string = string,
  Alias extends string = never,
> {
  /** Defaults consumed by active layers, appended to the admitted stance at publication. */
  readonly baseDefaults?: readonly IAutoMovieMotionHumanDefault.IUse[];

  /** Read only at final publication for supported timing with bound events. */
  readonly omitPhaseEvents?: boolean;

  /** Earlier action supplying the terminal posture for an entry with bindEnds. */
  readonly ends?: string;

  /**
   * The inputs for each side, of which the side a rule picks as the action is
   * entered replace all of these, such as the arm that shoots and the one that
   * stays free. Read before `instead`.
   */
  readonly sided?: IAutoMovieMotionHumanBinding.ISide<Phase, Alias>;

  /**
   * The inputs for each answer to a fact of another performer's action, of
   * which the one the fact gives as the action is entered replaces all of
   * these, such as a parry that meets a blade or closes a line. Read with
   * `sided`, before `instead`.
   */
  readonly against?: IAutoMovieMotionHumanBinding.IAgainst<Phase, Alias>;

  /**
   * What the same composition performs instead when a chance falls, such as a
   * misfire, or when the action is entered on one foot.
   */
  readonly instead?: IAutoMovieMotionHumanBinding.IAlternative;

  /** Operation arguments observed only when the referenced part executes. */
  readonly operands?: Readonly<Record<string, IAutoMovieMotionHumanOperand<Phase | Alias | "start" | "end">>>;

  /** Flat, ordered rows for the declaration's repeated operation group. */
  readonly groups?: Readonly<Record<string, readonly IAutoMovieMotionHumanOperand<Phase | Alias | "start" | "end">[]>>;

  /**
   * Event name resolved after every part and the composition are admitted.
   *
   * Overrides the declared event for this invocation, for example the final
   * named turn of a repeated action. A refused prefix never reads this field.
   */
  readonly decisive?: string;

  /** Family of this occurrence when determined by the live action. */
  readonly family?: IAutoMovieMotionHumanAuthoring.IPrepareResult["family"];

  /** Authored balance policy for this occurrence. */
  readonly balance?: IAutoMovieMotionHumanAuthoring.IPrepareResult["balance"];

  /** Original channels relinquished by the complete action or its retained prefix. */
  readonly yields?: IAutoMovieMotionHumanAuthoring.IPrepareResult["yields"];

  /** The clock this occurrence declares, read by an `input` timing. */
  readonly timing?: IAutoMovieMotionHumanPhases.ISequence<Phase, Alias>;

  /** Overrides in seconds for the named phases of a declared sequence. */
  readonly lengths?: Readonly<Partial<Record<Phase, number>>>;

  /** The other performers of an agreed clock's act, each with a role of its table. */
  readonly partners?: readonly IAutoMovieMotionHumanBinding.IPartner[];

  /** Live incoming cuts for this occurrence, also used by any retained prefix. */
  readonly accepts?: IAutoMovieMotionHumanPreparedCuts;

  /** Live interruption table for this occurrence, overriding the declared policy. */
  readonly interrupts?: IAutoMovieMotionHumanPreparedCuts;
}

export namespace IAutoMovieMotionHumanBinding {
  /** Locate one partner's declared action without importing its live context. */
  export interface IPartner {
    readonly performer: string;
    readonly action: string;
    readonly role: string;
  }

  export interface ISide<Phase extends string, Alias extends string> {
    /** What decides the acting side. */
    readonly by: IAutoMovieMotionHumanSideRule;

    /** The inputs when the left side acts. */
    readonly left: IAutoMovieMotionHumanBinding<Phase, Alias>;

    /** The inputs when the right side acts. */
    readonly right: IAutoMovieMotionHumanBinding<Phase, Alias>;
  }

  export interface IAgainst<Phase extends string, Alias extends string> {
    /** The fact that decides. */
    readonly when: IAutoMovieMotionHumanAgainst;

    /** The inputs when the fact holds. */
    readonly then: IAutoMovieMotionHumanBinding<Phase, Alias>;

    /** The inputs when it does not. */
    readonly otherwise: IAutoMovieMotionHumanBinding<Phase, Alias>;
  }

  export interface IAlternative {
    /** The chance, or the footing the action is entered on. */
    readonly when:
      | IAutoMovieMotionHumanChance
      | IAutoMovieMotionHumanWhenOneFooted;

    /** The inputs that replace all of these. */
    readonly play: IAutoMovieMotionHumanBinding<string, string>;
  }
}
