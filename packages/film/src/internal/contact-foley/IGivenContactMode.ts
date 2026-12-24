import type { IAutoMovieAcousticModes } from "@automovie/interface";

/** A body whose modes are given, whatever its size. */
export interface IGivenContactMode {
  kind: "modes";

  modes: readonly IAutoMovieAcousticModes.IMode[];

  /**
   * Contact duration, the noise burst's decay time constant, in seconds.
   */
  contactSeconds: number;
}
