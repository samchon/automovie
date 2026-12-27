/** Attachment and clearance of one side's posed lashes. */
export interface IHumanLashMeasurement {
  /** The wearer's side. */
  side: "left" | "right";

  /** Lashes measured. */
  lashes: number;

  /** Greatest distance from a shaft's start to its follicle on the posed skin, metres. */
  attachment: number;

  /** Shaft pieces crossing a posed lid triangle beyond the root. */
  lidCrossings: number;

  /** Shaft pieces crossing the posed globe, or null without a globe. */
  globeCrossings: number | null;

  /**
   * Minimum centreline clearance over complete segments, metres, or null
   * without a globe. A negative bound alone cannot establish contact.
   */
  globeClearance: number | null;

  /** Minimum clearance from the globe's bounding sphere at root radius, metres. */
  globeSurfaceClearance: number | null;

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
