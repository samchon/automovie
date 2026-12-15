import type {
  IAutoMovieSource,
  IAutoMovieViewSection,
  IAutoMovieViewSectionRange,
} from "@automovie/interface";

import * as implementation from "../../internal/conic/engineViewSectionRange";

/**
 * Existing finite native shoulder reach and its numerical source preparation.
 * The public ViewSection range and target solver share this calculation owner.
 */
export namespace AutoMovieCoreViewSectionRange {
  /**
   * Original accepted native girth residual and reach search scale, in source
   * length units.
   */
  export const TOLERANCE = implementation.TOLERANCE;

  /**
   * Accept the existing ellipse when its measured residual passes; otherwise
   * try one interior shoulder before requesting distant reach endpoints.
   */
  export function nearby(
    box: IAutoMovieViewSection.IBox,
    departures: IAutoMovieViewSection.ISection["shoulders"],
    girth: number,
  ): IAutoMovieViewSectionRange.IFamily {
    return implementation.nearby(box, departures, girth);
  }

  /** Admitted common-shoulder reach with original quarter departures. */
  export function create(
    box: IAutoMovieViewSection.IBox,
    departures: IAutoMovieViewSection.ISection["shoulders"] | undefined = undefined,
  ): IAutoMovieViewSection.IRange | null {
    return implementation.create(box, departures);
  }

  /** Prepare and measure the identical numeric candidate before admission. */
  export function measure(
    box: IAutoMovieViewSection.IBox,
    shoulders: IAutoMovieViewSection.ISection["shoulders"],
  ): IAutoMovieSource {
    return implementation.measure(box, shoulders);
  }
}
