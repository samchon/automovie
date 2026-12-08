import type { IPerson } from "./IPerson";
import type { ISegment } from "./ISegment";

/**
 * The person and action facts every evaluation of an action reads.
 */
export interface IEvaluationSource {
  /** The performer, whose own frames a track can read. */
  subject: IPerson["performer"]["subject"];

  /** The action's context, which its inputs are read in. */
  context: ISegment["context"];

  /** Whether nothing is laid over the action, so legs keep one still fit. */
  still: boolean;
}
