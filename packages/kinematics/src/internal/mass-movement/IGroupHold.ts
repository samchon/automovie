import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";

/** A hold that acts on one group. */
export interface IGroupHold {
  /** Its index among the holds of the call. */
  readonly number: number;

  /** 1 where the force of the answer acts on this group, and -1 where the opposite one does. */
  readonly side: 1 | -1;

  readonly hold: AutoMovieKinematicsMassMovement.IHold;
}
