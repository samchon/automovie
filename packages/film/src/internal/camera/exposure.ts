import type { IAutoMovieFilmView } from "@automovie/interface";

import { productRatio } from "../arithmetic/productRatio";

/**
 * Compute pupil diameter and linear exposure gain from aperture, shutter and ISO.
 *
 * @reference [Filament](https://github.com/google/filament): the exposure of a lens and
 * a shutter
 */
export function exposure(input: {
  readonly settings: IAutoMovieFilmView["settings"];
  readonly focalLength: number;
}): Pick<IAutoMovieFilmView, "pupilDiameter" | "exposure"> | null {
  const { aperture, shutter, iso, circleOfConfusion } = input.settings;
  if (aperture <= 0 || shutter <= 0 || iso <= 0 || circleOfConfusion <= 0)
    return null;
  const pupilDiameter: number = input.focalLength / aperture;
  const square = aperture * aperture;
  const divisor = 1.2 * (square / shutter) * (100 / iso);
  // Detect overflow or underflow in the divisor before taking its reciprocal.
  const gain = divisor > 0 && divisor < Infinity
    ? 1 / divisor
    : productRatio([shutter, iso], [1.2, 100, aperture, aperture]);
  // Own-arithmetic overflow check on ratio division.
  return gain > 0 && gain !== Infinity && pupilDiameter > 0 && pupilDiameter !== Infinity
    ? { pupilDiameter, exposure: gain }
    : null;
}
