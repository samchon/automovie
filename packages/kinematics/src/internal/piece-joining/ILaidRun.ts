import type { ILooseRun } from "../loose-running/ILooseRun";

/** A run of loose things that lies in a movement. */
export interface ILaidRun {
  /** What moves by itself in it, in the names of `looseKey`. */
  readonly members: string;

  /** The run. */
  readonly run: ILooseRun;
}
