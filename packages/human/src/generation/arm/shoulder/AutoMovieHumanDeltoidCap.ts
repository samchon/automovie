import type { IAutoMovieHumanDeltoidCap } from "@automovie/interface";

import { humanDeltoidCapAt } from "../../../internal/arm/deltoid-cap/humanDeltoidCapAt";

/**
 * Continue the humeral section above the joint, preserving its orientation
 * and following the lateral outline until the girdle takes over.
 */
export namespace AutoMovieHumanDeltoidCap {
  /**
   * The cap's ellipse at a height above the glenohumeral centre.
   *
   * @param input The centre and the outline.
   * @param y Height, mm.
   * @returns The ellipse, or null at and above the shoulder point or where the outline no longer encloses its centre.
   * @throws {RangeError} For a non-descending arm, invalid interval or a section below the centre.
   */
  export function at(
    input: IAutoMovieHumanDeltoidCap.IInput,
    y: number,
  ): IAutoMovieHumanDeltoidCap.IOval | null {
    return humanDeltoidCapAt(input, y);
  }
}
