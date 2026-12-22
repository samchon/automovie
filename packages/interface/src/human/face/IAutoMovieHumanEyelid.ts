/** Lid margin rules, with millimetre and dimensionless quantities separated. */
export namespace IAutoMovieHumanEyelid {
  /**
   * Lid rule constants in mm.
   *
   * - `band`: width, measured across the margin in projection, of the skin the
   *   lid band replaces outside the contact line.
   * - `upper`, `lower`: depth of the lid margin along the line of sight, from the
   *   contact line to the anterior edge, for each lid. The margin is about 2 mm
   *   wide (anterior lamella with the lashes to the posterior edge on the eye,
   *   Gray 1918) and inclined to the line of sight; the reference's anterior
   *   lid edge lies 0.6 to 1.1 mm in front of its contact line.
   * - `offset`: how far the anterior edge lies outward of the posterior edge in
   *   projection.
   * - `taper`: arc length from a canthus over which the margin depth grows from
   *   `merge` of its full value; the lids thin where they meet.
   * - `gap`: clearance of the posterior edge off the globe surface.
   * - `clearance`: least lid thickness over the globe across the band.
   */
  export interface IRule {
    /**
     * Projected width of rebuilt lid skin outside the contact line,
     * millimetres.
     */
    band: number;
    /** Upper-lid margin depth along the line of sight, millimetres. */
    upper: number;
    /** Lower-lid margin depth along the line of sight, millimetres. */
    lower: number;
    /**
     * Projected outward displacement of the anterior edge from the posterior
     * edge, millimetres.
     */
    offset: number;
    /**
     * Arc length from a canthus over which margin depth reaches its full value,
     * millimetres.
     */
    taper: number;
    /** Fraction of full lid depth retained at the canthus, dimensionless. */
    merge: number;
    /** Posterior-edge clearance above the eye-globe surface, millimetres. */
    gap: number;
    /**
     * Minimum lid thickness over the eye globe across the rebuilt band,
     * millimetres.
     */
    clearance: number;
  }
}
