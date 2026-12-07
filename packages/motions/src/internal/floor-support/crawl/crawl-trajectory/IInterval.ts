import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ICrawlSwing } from "../ICrawlSwing";

/**
 * A swing's unchanged event seconds.
 */
export interface IInterval extends ICrawlSwing {
  /**
   * The line between the swing's two prints, by the ratio of the swing.
   */
  line: (ratio: number) => IAutoMovieVector3;
}
