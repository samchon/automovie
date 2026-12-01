import type { IAutoMovieIntent } from "./IAutoMovieIntent";

/** A leaf. */
export interface IAutoMovieCompositionIntent {
  /** Discriminator. */
  type: "intent";

  /** The intent. */
  intent: IAutoMovieIntent;
}
