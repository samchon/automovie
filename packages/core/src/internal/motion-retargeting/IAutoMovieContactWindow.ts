import type { IAutoMoviePlantChain } from "@automovie/interface";

import type { IWindow as IIAutoMovieContactWindowWindow } from "../motion-validation/i-auto-movie-contact-window/IWindow";

/**
 * A chain plus the frames on which its contact must be preserved.
 */
export interface IAutoMovieContactWindow {
  chain: IAutoMoviePlantChain;

  /**
   * `null` detects stance against the ground; a span declares it.
   */
  window: IIAutoMovieContactWindowWindow | null;

  /** Read only the opening key and hold its point until the exclusive end. */
  plant?: boolean;
}
