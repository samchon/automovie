

/** The preparation and attack lengths in seconds. */
export interface IBallCourtPhrase {
  /**
   * Seconds into the stroke's start.
   */
  prepare: number;

  /**
   * Seconds of the stroke to its release or its peak.
   */
  attack: number;
}
