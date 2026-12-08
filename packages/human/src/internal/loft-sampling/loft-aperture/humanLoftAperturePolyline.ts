import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanLoftAperture,
} from "@automovie/interface";

import { humanLoftApertureEvaluate } from "./humanLoftApertureEvaluate";

/** Dense margin polyline, used for the range, crossings and the inside test. */
export function humanLoftAperturePolyline(
  aperture: IAutoMovieHumanLoftAperture,
): AutoMovieVector3Tuple[] {
  return Array.from(
    { length: SAMPLES },
    (_: unknown, i: number): AutoMovieVector3Tuple =>
      humanLoftApertureEvaluate(aperture, (2 * Math.PI * i) / SAMPLES),
  );
}

/**
 * Margin samples used by the polyline.
 */
const SAMPLES: number = 720;
