import type { IAutoMovieLoftSectionJet } from "@automovie/interface";

/** The numeric section last prepared at one physical station. */
export interface IOriginalViewSection {
  /** Station of the prepared section, in mm. */
  station?: number;

  /** The prepared section's reader by phase. */
  read?: (phase: number) => IAutoMovieLoftSectionJet;
}
