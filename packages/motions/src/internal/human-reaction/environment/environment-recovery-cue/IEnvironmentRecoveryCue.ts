import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A measured cue: its source, velocity change and direction.
 */
export interface IEnvironmentRecoveryCue {
  /**
   * The named source: the obstruction, the support prop or `floor`.
   */
  source: string;

  /**
   * The velocity change, metres per second.
   */
  severity: number;

  /**
   * Its horizontal unit direction.
   */
  direction: IAutoMovieVector3;
}
