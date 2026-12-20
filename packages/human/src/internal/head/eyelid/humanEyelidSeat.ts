import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanEyeSeat,
  IAutoMovieHumanEyelid,
  IAutoMovieHumanLoftAperture,
} from "@automovie/interface";

import { humanEyeGlobeSeat } from "../eye-globe/humanEyeGlobeSeat";
import { humanEyelidNormalize } from "./humanEyelidNormalize";

/**
 * Seated globe frame of an eye: the biometric globe moved along the
 * aperture's line of sight onto the calibrated sphere by
 * {@link AutoMovieHumanEyeGlobe.seat}, as the appearance layer seats the
 * visible eyeball.
 *
 * @param aperture The eye's aperture, for its line of sight
 * @param eye Calibrated eye sphere
 * @returns Globe frame in calibration mm
 */
export function humanEyelidSeat(
  aperture: IAutoMovieHumanLoftAperture,
  eye: IAutoMovieHumanEyeSeat,
): IAutoMovieHumanEyelid.IGlobe {
  const forward: AutoMovieVector3Tuple = humanEyelidNormalize(aperture.forward);
  const up: AutoMovieVector3Tuple = humanEyelidNormalize(
    AutoMovieGeometrySolidVector.sub(
      [0, 1, 0],
      AutoMovieGeometrySolidVector.scale(forward, forward[1]),
    ),
  );
  const shift: number = humanEyeGlobeSeat(eye.radius);
  return {
    centre: AutoMovieGeometrySolidVector.add(
      eye.centre,
      AutoMovieGeometrySolidVector.scale(forward, shift),
    ),
    forward,
    up,
    lateral: AutoMovieGeometrySolidVector.cross(forward, up),
  };
}
