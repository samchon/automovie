import type { ILooseRun } from "./ILooseRun";

/** How loose things that are run together have moved in one leg and behind it. */
export interface ILooseCourse {
  /** Numbers of the bodies that move in it, each once and rising. */
  readonly bodies: Int32Array;

  /** Numbers of the bodies whose movement it reads. */
  readonly leaders: Int32Array;

  /** The things that move by themselves in it, in the names of `looseKey`. */
  readonly members: string;

  /** The run from which the first one goes on, or `null` at the begin. */
  readonly before: ILooseRun | null;

  /** The runs, each from the end of the one before. */
  readonly runs: readonly ILooseRun[];

  /** The same up to the second at which the leg ended, with a last run that ends there. */
  readonly stopped: readonly ILooseRun[];
}
