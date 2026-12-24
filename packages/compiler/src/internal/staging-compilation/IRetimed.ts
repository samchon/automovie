import type { IPassState } from "./IPassState";
import type { ITimed } from "./ITimed";

/** A staging at new seconds, from which its movement is worked out again. */
export interface IRetimed {
  readonly type: "again";

  /** The staging with its new seconds. */
  readonly timed: ITimed;

  /** What led to them. */
  readonly state: IPassState;
}
