import type { ILooseRequest } from "./ILooseRequest";
import type { ILooseRun } from "./ILooseRun";

/** The runs of one request of loose things in one leg. */
export interface ILooseLeg {
  /** The request, in the numbers of the plan. */
  readonly request: ILooseRequest;

  /** The run from which the first one goes on, by `continueRuns`, or `null` at the begin of the request. */
  readonly before: ILooseRun | null;

  /** The runs of this leg, each from the end of the one before. None when no body of it begins there. */
  readonly runs: readonly ILooseRun[];
}
