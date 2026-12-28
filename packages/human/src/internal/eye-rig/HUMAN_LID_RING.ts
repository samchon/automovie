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
  /**
   * Sections of the ring. Derived: the least multiple of four at which the skin between two sections keeps within 0.028 mm of the
   * head's in the strip that both share. With 44 it left that skin by 0.032 mm on the average man.
   */
  stations: 48,
  /**
   * Share of the turn at which the margin's front edge lies. It counts by the
   * mean lengths of a section's steps, so it shifts by a hundredth with their size.
   * Derived: 0.0347 on the sections that `drawHumanLids` draws for the reference woman, whose margin is ~2 mm deep with an edge
   * rounded by a third of the way and a gentle caruncle wrap in the inner corner.
   */
  front: 0.035,
} as const;
