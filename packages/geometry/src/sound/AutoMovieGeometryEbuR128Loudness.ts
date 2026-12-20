import type { IAutoMovieLoudnessIntent } from "@automovie/interface";

/**
 * Loudness targets of a production that declares none.
 *
 * EBU R 128 (2020): −23 LUFS programme loudness, ±0.5 LU deviation and a −1
 * dBTP true peak. Dialogue is levelled to the same loudness.
 */
export const AutoMovieGeometryEbuR128Loudness: Readonly<IAutoMovieLoudnessIntent> = {
  integratedLufs: -23,
  toleranceLu: 0.5,
  maximumTruePeakDbtp: -1,
};
