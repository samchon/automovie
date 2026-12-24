import type { AutoMovieAcousticMaterial } from "@automovie/interface";

import type { ContactModeMaterial } from "./ContactModeMaterial";

export interface IContactModes {
  /**
   * Lowest synthesized mode frequency in Hz.
   */
  audibleHz: number;

  /**
   * Amplitude of the seeded contact-noise burst against unit mode gain.
   */
  noiseShare: number;

  /**
   * Amplitude in the mix of modes of unit gain at unit level.
   */
  ringLevel: number;

  /**
   * Amplitude in the mix of the contact pulse itself at unit level.
   */
  pulseLevel: number;

  /**
   * Free-free beam roots β_n of cos β · cosh β = 1, lowest first.
   */
  beamRoots: readonly number[];

  /**
   * Relative amplitude of each beam mode, aligned with beamRoots.
   */
  beamGains: readonly number[];

  /**
   * Synthesis row of each named acoustic class.
   */
  materials: Readonly<
    Record<Extract<AutoMovieAcousticMaterial, string>, ContactModeMaterial>
  >;
}
