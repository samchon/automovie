/** Attachment and clearance of one side's posed lashes. */
export interface IHumanLashMeasurement {
  /** The wearer's side. */
  side: "left" | "right";

  /** Lashes measured. */
  lashes: number;

  /** Greatest distance from a root to its posed ciliary edge, metres. */
  attachment: number;

  /** Greatest angle between a root's tangent and its posed ciliary edge, radians. */
  tangent: number;

  /**
   * Greatest angle between a root's tangent and the plane of its posed strip
   * triangle, radians.
   */
  plane: number;

  /** Shaft pieces crossing a posed lid triangle beyond the root. */
  lidCrossings: number;

  /** Shaft pieces crossing the posed globe, or null without a globe. */
  globeCrossings: number | null;

  /**
   * Least distance from a shaft point outside the globe's bounding sphere,
   * metres, or null without a globe. A positive value proves clearance; a
   * negative value alone proves no contact.
   */
  globeClearance: number | null;

  /**
   * Least gap between upper and lower shaft surfaces at root radius,
   * metres; negative where they interpenetrate.
   */
  rowClearance: number;

  /** Upper and lower piece pairs closer than their root radii's sum. */
  rowContacts: number;

  /** Longest posed centreline of the upper then the lower row, metres. */
  longest: [number, number];
}
