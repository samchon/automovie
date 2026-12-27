/**
 * Chart of the drawn lids (`drawHumanLids`), one ring round the opening of an eye.
 *
 * A vertex's first coordinate counts the ring's sections from the outer corner
 * under the eye to the inner one and back over it. Both corners lie halfway
 * between two sections, so a section and its count from the ring's end have the
 * same share of the lid's length. The second one turns round the section from the
 * margin's back edge over its front edge to the skin.
 */
export const HUMAN_LID_RING = {
  /** Sections of the ring. */
  stations: 44,
  /**
   * Share of the turn at which the margin's front edge lies. It counts by the
   * mean lengths of a section's steps, so it shifts by a hundredth with their size.
   * Derived: 0.0347 on the sections that `drawHumanLids` draws for the reference woman.
   */
  front: 0.035,
} as const;
