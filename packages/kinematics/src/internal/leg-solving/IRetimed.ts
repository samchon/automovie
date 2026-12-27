import type { ILook } from "./ILook";
import type { ILooked } from "./ILooked";
import type { ILooks } from "./ILooks";
import type { IPassState } from "./IPassState";
import type { ITimed } from "./ITimed";

/** A staging at new seconds, from which its movement is worked out again. */
export interface IRetimed {
  readonly type: "again";

  /** The staging with its new seconds. */
  readonly timed: ITimed;

  /** What led to them. */
  readonly state: IPassState;

  /** The look that asked for them, at the seconds before. Absent, they were asked for without one. */
  readonly look?: ILook;

  /** The last look of the movement that is given up, so that the next one begins at it. Absent, there was none. */
  readonly looked?: ILooked;

  /** All looks of the movement that is given up. Absent while its play has not ended. */
  readonly looks?: ILooks;
}
