/**
 * One lid's free margin on the rest skin, recovered from the eyelid port.
 *
 * The anterior path is the ciliary line, where the margin strip meets the
 * outer skin. The posterior path is the mucocutaneous edge, where the strip
 * meets the orbital lining. Both run from the medial to the lateral canthus.
 */
export interface IHumanLashMargin {
  /** The wearer's side. */
  side: "left" | "right";

  /** The lid. */
  row: "upper" | "lower";

  /** Body vertices of the ciliary line, medial to lateral. */
  anterior: Uint32Array;

  /** Rest arc length from the medial canthus at each anterior vertex, metres. */
  arc: Float64Array;

  /** Body vertices of the posterior edge, medial to lateral. */
  posterior: Uint32Array;

  /**
   * The strip triangle on each anterior edge, three body vertices each, the
   * edge's own two first.
   */
  shelf: Uint32Array;
}
