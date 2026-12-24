import type { IFinished } from "./IFinished";
import type { IOpenedLeg } from "./IOpenedLeg";

/** Where one movement goes on, with everything that is known of what is finished. */
export interface IBegunLeg {
  /** What the player of the leg reads of it. */
  readonly opened: IOpenedLeg;

  /** The finished movement in the numbers of the plan, or `null` at the begin of a staging. */
  readonly front: IFinished | null;
}
