import type { ILook } from "./ILook";
import type { ITimed } from "./ITimed";

/** A look with the times at which it was made. What of it holds at other times, its next reader tells. */
export interface ILooked {
  /** The staging at its seconds then. */
  readonly timed: ITimed;

  /** What was seen. */
  readonly look: ILook;
}
