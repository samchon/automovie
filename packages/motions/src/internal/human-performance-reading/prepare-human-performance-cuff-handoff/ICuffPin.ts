import type { IAutoMovieVector3 } from "@automovie/interface";

import type { CuffHand } from "./CuffHand";

/** A transferred cuff pin admitted on a separate holder's hand. */
export interface ICuffPin {
  /** The authored anchor's id. */
  readonly id: string;

  /** The cloth particle the pin holds. */
  readonly particle: number;

  /** The holder. */
  readonly actor: string;

  /** The holder's hand. */
  readonly hand: CuffHand;

  /** The pin's offset on the hand. */
  readonly offset: IAutoMovieVector3;
}
