/** The incident energy is too little for the fragments' momentum. */
export interface IFractureEnergyInsufficient {
  /** Marks the energy as too little. */
  sufficient: false;

  /**
   * The least binary64 energy that is enough, joules, or null when no finite
   * energy is.
   */
  minimum: number | null;
}
