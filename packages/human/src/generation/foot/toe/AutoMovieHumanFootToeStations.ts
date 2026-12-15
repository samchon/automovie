import type { IAutoMovieHumanFootToeSpan } from "@automovie/interface";

import { humanFootToeStationsOf } from "../../../internal/digit/foot-toe-stations/humanFootToeStationsOf";

/**
 * The lengths along a toe's line at which its chain has sections: a fixed
 * count of evenly spaced shaft sections from the first own section to where
 * the tip starts to round, then the tip's three, close together where the tip
 * rounds.
 *
 * The count is the toe's own (`AutoMovieHumanFootPrior`, `sections`), never
 * stepped from a spacing: a count stepped by a fixed spacing flips with the
 * inputs and moves the tip's shape between one side's toe and the other's
 * reflection. The reference's bone-normal sections of f1's toes (every 2 mm)
 * are 29 for the hallux and the second toe, 25 for the third, 21 for the
 * fourth and 19 for the fifth, and a toe keeps at least that many.
 */
export namespace AutoMovieHumanFootToeStations {
  /**
   * The section lengths of a toe, increasing, from its first section to its cap.
   *
   * @param toe The toe's span.
   * @param sections The toe's section count, at least 5.
   */
  export function of(
    toe: IAutoMovieHumanFootToeSpan.IToe,
    sections: number,
  ): number[] {
    return humanFootToeStationsOf(toe, sections);
  }
}
