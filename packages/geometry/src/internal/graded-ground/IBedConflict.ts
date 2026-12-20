import type { IAutoMovieHeightRule } from "@automovie/interface";

/** How far one bed's verge would move another bed, and where. */
export interface IBedConflict {
  /** Metres; none or less where both keep their heights. */
  readonly excess: number;

  /** The place on the other bed where it is greatest. */
  readonly at: IAutoMovieHeightRule.IBedCorner;
}
