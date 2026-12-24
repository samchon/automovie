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
