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

  /**
   * Rest arc length from the medial canthus at each anterior vertex, metres.
   * Without a strip the line steps from vertex to vertex of the cut, so the
   * length is that of the line smoothed over `HUMAN_LASH_SMOOTHING`.
   */
  arc: Float64Array;

  /** Body vertices of the posterior edge, medial to lateral. */
  posterior: Uint32Array;

  /**
   * The strip triangle on each anterior edge, three body vertices each, the
   * edge's own two first.
   */
  shelf: Uint32Array;

  /**
   * Edges of the pocket's wall beside the line, two body vertices each, on a
   * lid without a margin strip. Its lashes take their frame from here: the wall
   * follows the globe, while the skin beside the line can hang over it.
   */
  wall?: Uint32Array;

  /**
   * Edges of the outer skin beside the line, two body vertices each, on a lid
   * without a margin strip. The line is the back edge of such a lid, and its
   * lashes stand on the front one, which this skin turns over.
   */
  skin?: Uint32Array;
}
