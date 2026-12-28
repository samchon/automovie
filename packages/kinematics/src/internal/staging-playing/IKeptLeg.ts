import type { IBegunLeg } from "./IBegunLeg";
import type { IFinished } from "./IFinished";

/** A leg as it begins beside the same leg of another edition of the staging. */
export interface IKeptLeg {
  /** What the player reads. It holds the whole movement of a body that keeps the one of the other edition. */
  readonly opened: IBegunLeg["opened"];

  /** What the other edition gives for this leg, or `null` when no body takes anything over. */
  readonly behind: IFinished | null;

  /** Ids of the bodies in `behind` with work that was left out, because it begins behind the end of the leg. */
  readonly undone: readonly string[];

  /** Ids of the bodies that both editions move in the same way up to the end of the leg. */
  readonly alike: ReadonlySet<string>;
}
