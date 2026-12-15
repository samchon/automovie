import type { IAutoMovieHumanLegCrotchHeight } from "@automovie/interface";

import { humanLegCrotchHeightOf } from "../../../internal/leg/leg-crotch-height/humanLegCrotchHeightOf";

/**
 * The crotch's height from the inseam's definition: ISO 8559-1 5.7.6 defines
 * the inside leg length as the vertical distance from the crotch to the outer
 * ankle point (the lateral malleolus), so the crotch stands at the inseam
 * plus the lateral malleolus height.
 *
 * The trunk builds its bottom ring at this height and the leg ends on that
 * ring, so the leg's length is the inseam less the ankle ring's rise over the
 * malleolus, never a regression on stature, thigh and sex. The former fitted
 * line read 6.7, 6.2 mm under this on f1 and f2, 4.3 mm over on m1 and 8.9 mm
 * under on m2.
 */
export namespace AutoMovieHumanLegCrotchHeight {
  /**
   * The crotch height.
   *
   * @param input The inseam and the lateral malleolus height.
   * @returns Crotch height above the floor, calibration mm.
   * @throws {Error} When either input is not positive.
   */
  export function of(input: IAutoMovieHumanLegCrotchHeight.IInput): number {
    return humanLegCrotchHeightOf(input);
  }
}
