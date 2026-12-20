import type { IAutoMovieFilmView } from "@automovie/interface";

// Filament 4955d40315e8 Exposure.cpp:26–47,81–93 and details/Camera.cpp:312–315.
export function exposure(input: {
  readonly settings: IAutoMovieFilmView["settings"];
  readonly focalLength: number;
}): Pick<IAutoMovieFilmView, "pupilDiameter" | "exposure"> | null {
  const { aperture, shutter, iso, circleOfConfusion } = input.settings;
  if (![aperture, shutter, iso, circleOfConfusion].every((n: number): boolean => n > 0 && Number.isFinite(n)))
    return null;
  const pupilDiameter: number = input.focalLength / aperture;
  const gain: number = 1 / (1.2 * (aperture * aperture / shutter) * (100 / iso));
  return gain > 0 && Number.isFinite(gain) && pupilDiameter > 0 && Number.isFinite(pupilDiameter)
    ? { pupilDiameter, exposure: gain } : null;
}
