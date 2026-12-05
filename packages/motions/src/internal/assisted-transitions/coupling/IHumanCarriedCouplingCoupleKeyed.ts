import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanCarried,
} from "@automovie/interface";

import type { IHumanCarriedCouplingSeatSeat } from "../seat/IHumanCarriedCouplingSeatSeat";

/**
 * One bearer's key: the borne body's row on it and the grips its hands may
 * take, the described one first.
 */
export interface IHumanCarriedCouplingCoupleKeyed {
  /**
   * The borne body's row on this bearer.
   */
  row: IAutoMovieMotionHumanCarried.IRow;

  /**
   * The borne regions the bearer's left and right hands hold: the described
   * grip first, then nearer ones in preference order.
   */
  grips: readonly (readonly [
    AutoMovieHumanoidRegion | null,
    AutoMovieHumanoidRegion | null,
  ])[];

  /**
   * Whether the borne body's lowest region also rests on the floor, as in a
   * drag.
   */
  ground: boolean;

  /**
   * The bearer's hands locked under the borne body, each carrying a borne
   * region on its palm, as in a hand seat; none when absent. With any, the
   * body rests on these palms alone and the row's resting regions are not
   * read (`HumanCarriedCouplingSeat`).
   */
  seats?: readonly IHumanCarriedCouplingSeatSeat[];

  /**
   * Whether the body rests on the seat's palms alone, the row's resting
   * regions unread, as a hand seat does; with resting regions it rests on
   * both. False when absent.
   */
  onHands?: boolean;

  /**
   * The elbow's carrying flexion a seat's palms are placed at, degrees.
   */
  elbow?: number;
}
