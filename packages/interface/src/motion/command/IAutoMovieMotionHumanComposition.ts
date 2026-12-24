import type { IAutoMovieMotionHumanAuthoring } from "../human/authoring/IAutoMovieMotionHumanAuthoring";
import type { IAutoMovieMotionHumanAgreedTiming } from "./IAutoMovieMotionHumanAgreedTiming";
import type { IAutoMovieMotionHumanBaseFailure } from "./IAutoMovieMotionHumanBaseFailure";
import type { IAutoMovieMotionHumanEach } from "./IAutoMovieMotionHumanEach";
import type { IAutoMovieMotionHumanInputTiming } from "./IAutoMovieMotionHumanInputTiming";
import type { IAutoMovieMotionHumanPart } from "./IAutoMovieMotionHumanPart";
import type { IAutoMovieMotionHumanPartInputs } from "./IAutoMovieMotionHumanPartInputs";
import type { IAutoMovieMotionHumanPartPrepared } from "./IAutoMovieMotionHumanPartPrepared";
import type { IAutoMovieMotionHumanPreparedTiming } from "./IAutoMovieMotionHumanPreparedTiming";
import type { IAutoMovieMotionHumanSequenceTiming } from "./IAutoMovieMotionHumanSequenceTiming";
import type { IAutoMovieMotionHumanStage } from "./IAutoMovieMotionHumanStage";
import type { IAutoMovieMotionHumanSummaryTiming } from "./IAutoMovieMotionHumanSummaryTiming";
import type { IAutoMovieMotionHumanSupportedTiming } from "./IAutoMovieMotionHumanSupportedTiming";

/**
 * A human action with a shared clock and ordered part outcomes.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanComposition<
  Phase extends string = string,
  Alias extends string = never,
> {
  /** Compose support and body parts under the human action policy. */
  readonly type: "human";

  /** A timing failure exits before the first part. */
  readonly timing:
    | IAutoMovieMotionHumanSequenceTiming<Phase, Alias>
    | IAutoMovieMotionHumanAgreedTiming<Phase, Alias>
    | IAutoMovieMotionHumanInputTiming
    | IAutoMovieMotionHumanPreparedTiming
    | IAutoMovieMotionHumanSupportedTiming
    | IAutoMovieMotionHumanSummaryTiming;

  /** Append bound default uses to the standing base after all active layers have run. */
  readonly bindBaseDefaults?: true;

  /** Support for this action, available in the reserved slot "base". */
  readonly base: IAutoMovieMotionHumanPart<Phase | Alias | "start" | "end">;

  /**
   * Stop on a refused base and project the declared clock onto its retained
   * prefix. Available for sequence and prepared clocks. A supported or
   * reduced clock already owns its refusal projection.
   */
  readonly onBaseFailure?: IAutoMovieMotionHumanBaseFailure;

  /**
   * Ordered prerequisites, occupying slots after the base and before parts.
   * A refusal retains the completed prefix and the family only. Successful
   * stages contribute warnings in order and publish through explicit slots.
   */
  readonly stages?: readonly IAutoMovieMotionHumanStage[];

  /**
   * Publish successful prerequisite warnings in evaluation order by default,
   * or with each prerequisite's first published slot. A refused prerequisite
   * always reports the evaluated prefix once in its original order.
   */
  readonly stageWarnings?: "evaluation" | "publication";

  /**
   * Number of independent opening parts to admit together after the base
   * on a prepared clock. Evaluate them in declaration order. If any refuse,
   * publish their successes first, then their failures, preserving order
   * within both groups. Do not evaluate the suffix or read the final policy.
   *
   * @minimum 1
   * @maximum 9007199254740991
   * @type int64
   */
  readonly independentPrefix?: number;

  /**
   * Parts run in authored order.
   *
   * Name any outcome needed elsewhere with
   * "as". Names are unique across stages and parts. Refuse missing, duplicate
   * and forward references before running an operation.
   */
  readonly parts: readonly (
    (IAutoMovieMotionHumanPart<Phase | Alias | "start" | "end"> | IAutoMovieMotionHumanPartInputs)
    & Partial<Readonly<Record<"as", string>>>
  )[];

  /** Ordered rows after the fixed publication slots, on a full clock. */
  readonly each?: IAutoMovieMotionHumanEach;

  /** Append earlier command outcomes in this order. Empty appends nothing. */
  readonly tail?: readonly IAutoMovieMotionHumanPartPrepared[];

  /** Events, interruption rules and other action-level choices. */
  readonly policy: Omit<IAutoMovieMotionHumanAuthoring.IPrepareResult, "phases" | "base" | "parts">;
}
