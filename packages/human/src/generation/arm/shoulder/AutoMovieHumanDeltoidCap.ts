import type { IAutoMovieHumanDeltoidCap } from "@automovie/interface";

import { humanDeltoidCapAt } from "../../../internal/arm/deltoid-cap/humanDeltoidCapAt";

/**
 * The deltoid cap: the arm's cap about the glenohumeral centre, the arm's
 * horizontal ellipse above the centre's height, where the ellipse's lateral
 * extreme follows the shoulder cap's outline instead of the arm's edge. Its
 * own centre is the humeral head's (the glenohumeral centre), not the shoulder
 * girdle's, which stands at the acromioclavicular joint.
 *
 * The ellipse keeps its centre and its aspect `AutoMovieHumanShoulderCap.STRETCH` and
 * shrinks to nothing at the shoulder point, so the cap merges with the girdle
 * at the point where both stand at the same lateral place.
 */
export namespace AutoMovieHumanDeltoidCap {
  /**
   * The cap's ellipse at a height above the glenohumeral centre.
   *
   * @param input The centre and the outline.
   * @param y Height, mm.
   * @returns The ellipse, or null at and above the shoulder point and where it is too small to keep.
   */
  export function at(
    input: IAutoMovieHumanDeltoidCap.IInput,
    y: number,
  ): IAutoMovieHumanDeltoidCap.IOval | null {
    return humanDeltoidCapAt(input, y);
  }
}
