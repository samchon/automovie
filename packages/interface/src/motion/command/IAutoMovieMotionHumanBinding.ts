import type { IAutoMovieMotionHumanAuthoring } from "../human/authoring/IAutoMovieMotionHumanAuthoring";
import type { IAutoMovieMotionHumanDefault } from "../human/authoring/IAutoMovieMotionHumanDefault";
import type { IAutoMovieMotionHumanPreparedCuts } from "../human/performance/IAutoMovieMotionHumanPreparedCuts";
import type { IAutoMovieMotionHumanPhases } from "../human/timing/IAutoMovieMotionHumanPhases";
import type { IAutoMovieMotionHumanAgainst } from "./IAutoMovieMotionHumanAgainst";
import type { IAutoMovieMotionHumanChance } from "./IAutoMovieMotionHumanChance";
import type { IAutoMovieMotionHumanLoop } from "./IAutoMovieMotionHumanLoop";
import type { IAutoMovieMotionHumanOperand } from "./IAutoMovieMotionHumanOperand";
import type { IAutoMovieMotionHumanSideRule } from "./IAutoMovieMotionHumanSideRule";
import type { IAutoMovieMotionHumanWhenOneFooted } from "./IAutoMovieMotionHumanWhenOneFooted";

/**
 * Inputs supplied when a prepared composition runs for one occurrence.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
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

  /** Repeat one contiguous range of the bound input clock within this action. */
  readonly cycle?: IAutoMovieMotionHumanBinding.ICycle<Phase>;

  /** Repeat the whole action. It plays once when absent. */
  readonly loop?: IAutoMovieMotionHumanLoop;

  /**
   * Play the left-right mirror image of these inputs and their composition. It
   * plays as stated when absent.
   *
   * Every side, limb, bone and hand changes to the other one. Turns and leans
   * of the trunk and the head, sideways offsets and the lateral part of every
   * direction change sign. The declaration is mirrored before anything is
   * solved, so the image keeps every limit and contact on its own.
   *
   * A place fixed in the world and a site of a prop stay where they are. An
   * action whose hand holds a prop needs that prop in the other hand.
   */
  readonly mirror?: true;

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
  /**
   * One authored cycle on an input timing. Repeat the inclusive phase range
   * in order after binding lengths and before scheduling. Keep the prefix and
   * suffix once. Append the one-based decimal iteration to each local phase
   * and alias, including on the first pass. Refuse collisions with any other
   * instant. Outside the cycle use the published name, e.g. `finish2` for
   * the second finish. Keep zero-based iteration paths in findings.
   *
   * Repeat the contiguous local rows of drive.keys, support.keys,
   * support.stances and custodyMove.path by their time. Repeat support
   * contacts, selfContacts and flights starting on a local instant through
   * a local end or the boundary. Resolve references within each row against
   * that iteration. Preserve a continuous hold across adjacent identical
   * stances. A whole-action contact without a start stays a single hold.
   * Refuse ambiguous references and unsupported operands before publication.
   */
  export interface ICycle<Phase extends string = string> {
    /**
     * Complete passes through the range.
     *
     * @type int64
     * @minimum 1
     * @maximum 9007199254740991
     */
    readonly count: number;
    /** First phase of the range, before suffixing. */
    readonly first: Phase;
    /** Last phase of the range, which may also be the first. */
    readonly last: Phase;
    /**
     * Local name for the next pass's opening, or the original successor
     * on the final pass (end when there is no successor). Reserve a distinct
     * nonblank name. It emits no additional event.
     */
    readonly boundary: string;
  }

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
    readonly match: IAutoMovieMotionHumanBinding<Phase, Alias>;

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
