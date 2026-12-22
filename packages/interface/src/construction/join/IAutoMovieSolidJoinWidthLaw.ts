/** A part chord read at each trace parameter. */
export interface IAutoMovieSolidJoinWidthLaw {
  /** Discriminator of a sampled chord law. */
  type: "sampled";

  /**
   * Positive finite chord in millimetres at trace parameter t in radians,
   * read repeatedly under the same stability terms as the host law.
   */
  width(t: number): number;
}
