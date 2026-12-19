import type { IAutoMovieMotionError } from "../../errors/IAutoMovieMotionError";
import type { IAutoMovieMotionHumanActionContext } from "../human/action/IAutoMovieMotionHumanActionContext";
import type { IAutoMovieMotionHumanAuthoring } from "../human/authoring/IAutoMovieMotionHumanAuthoring";
import type { IAutoMovieMotionHumanBase } from "../human/authoring/IAutoMovieMotionHumanBase";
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

  /** The admitted terminal posture, read only by an entry with bindEnds. */
  readonly ends?: IAutoMovieMotionHumanBase;

  /**
   * The inputs for each side, of which the side a rule picks as the action is
   * entered replace all of these, such as the arm that shoots and the one that
   * stays free. Read before `instead`.
   */
  readonly sided?: {
    /** What decides the acting side. */
    readonly by: IAutoMovieMotionHumanSideRule;

    /** The inputs when the left side acts. */
    readonly left: IAutoMovieMotionHumanBinding<Phase, Alias>;

    /** The inputs when the right side acts. */
    readonly right: IAutoMovieMotionHumanBinding<Phase, Alias>;
  };

  /**
   * The inputs for each answer to a fact of another performer's action, of
   * which the one the fact gives as the action is entered replaces all of
   * these, such as a parry that meets a blade or closes a line. Read with
   * `sided`, before `instead`.
   */
  readonly against?: {
    /** The fact that decides. */
    readonly when: IAutoMovieMotionHumanAgainst;

    /** The inputs when the fact holds. */
    readonly then: IAutoMovieMotionHumanBinding<Phase, Alias>;

    /** The inputs when it does not. */
    readonly otherwise: IAutoMovieMotionHumanBinding<Phase, Alias>;
  };

  /**
   * The action's parameters for this occurrence, which replace the context's
   * for every reader after it, such as the stances of the side a rule picks.
   */
  readonly params?: object;

  /**
   * What the same composition performs instead when a chance falls, such as a
   * misfire, or when the action is entered on one foot.
   */
  readonly instead?: {
    /** The chance, or the footing the action is entered on. */
    readonly when:
      | IAutoMovieMotionHumanChance
      | IAutoMovieMotionHumanWhenOneFooted;

    /** The inputs that replace all of these. */
    readonly play: IAutoMovieMotionHumanBinding<string, string>;
  };

  /** Existing part outcomes in prepared reference order. */
  readonly parts?: readonly IAutoMovieMotionHumanAuthoring.IPartOutcome[];

  /** Operation arguments observed only when the referenced part executes. */
  readonly operands?: readonly IAutoMovieMotionHumanOperand<Phase | Alias | "start" | "end">[];

  /** Flat, ordered rows for the declaration's repeated operation group. */
  readonly groups?: readonly (readonly IAutoMovieMotionHumanOperand<Phase | Alias | "start" | "end">[])[];

  /**
   * Iterate a reached tail once before inspecting its findings. Bind a fresh
   * iterator for each attempt when the source cannot be traversed twice.
   */
  readonly tails?: readonly Iterable<IAutoMovieMotionHumanAuthoring.IPartOutcome>[];

  /** The active physical interval. Explicit null disables the base interval. */
  readonly physicalWindow?: IAutoMovieMotionHumanAuthoring.IPrepareResult["physicalWindow"];

  /**
   * Earlier findings to prepend only after ordinary final assembly, including
   * a refusal of its last part. Early prerequisites do not read this list.
   */
  readonly assemblyWarnings?: readonly IAutoMovieMotionError[];

  /**
   * Findings to prepend once the entire independent prefix succeeds. These
   * apply even when a later prerequisite prevents final assembly.
   */
  readonly admittedWarnings?: readonly IAutoMovieMotionError[];

  /**
   * Event name resolved after every part and the composition are admitted.
   *
   * Overrides the declared event for this invocation, for example the final
   * named turn of a repeated action. A refused prefix never reads this field.
   */
  readonly decisive?: string;

  /** Realized end, events and optional uses for a reduced-clock composition. */
  readonly summaries?: readonly IAutoMovieMotionHumanAuthoring.IPrepareResult["phases"][];

  /** Family of this occurrence when determined by the live action. */
  readonly family?: IAutoMovieMotionHumanAuthoring.IPrepareResult["family"];

  /** Authored balance policy for this occurrence. */
  readonly balance?: IAutoMovieMotionHumanAuthoring.IPrepareResult["balance"];

  /** Resolved balance interval. An explicit inactive window overrides the base. */
  readonly balanceWindow?: IAutoMovieMotionHumanAuthoring.IPrepareResult["balanceWindow"];

  /** Original channels relinquished by the complete action or its retained prefix. */
  readonly yields?: IAutoMovieMotionHumanAuthoring.IPrepareResult["yields"];

  /** Existing clocks in prepared reference order. */
  readonly clocks?: readonly IAutoMovieMotionHumanPhases<Phase | Alias | "start" | "end">[];

  /** The clock this occurrence declares, read by an `input` timing. */
  readonly timing?: IAutoMovieMotionHumanPhases.ISequence<Phase, Alias>;

  /** Overrides in seconds for the named phases of a declared sequence. */
  readonly lengths?: Readonly<Partial<Record<Phase, number>>>;

  /** The other performers of an agreed clock's act, each with a role of its table. */
  readonly partners?: readonly IAutoMovieMotionHumanActionContext.IPartner[];

  /** Live incoming cuts for this occurrence, also used by any retained prefix. */
  readonly accepts?: IAutoMovieMotionHumanPreparedCuts;

  /** Live interruption table for this occurrence, overriding the declared policy. */
  readonly interrupts?: IAutoMovieMotionHumanPreparedCuts;
}
