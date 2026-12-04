import type { AutoMovieVector3Tuple, IAutoMovieHumanLoftAperture } from "@automovie/interface";

import { evaluate } from "./evaluate";

export function polyline(
  aperture: IAutoMovieHumanLoftAperture,
): AutoMovieVector3Tuple[] {
  return Array.from(
    { length: SAMPLES },
    (_: unknown, i: number): AutoMovieVector3Tuple =>
      evaluate(aperture, (2 * Math.PI * i) / SAMPLES),
  );
}

/*
 * Margin samples used by the polyline.
 */
const SAMPLES: number = 720;
