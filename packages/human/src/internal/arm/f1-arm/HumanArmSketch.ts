/** Signed millimetres along the two transported transverse axes. */
type Contact = readonly [u: number, v: number];

/** Median fullness and the two rational shoulders, from axial to lateral. */
type Arc = readonly [median: number, axial: number, lateral: number];

/**
 * Material distance increases distally from the named joint. Contacts
 * follow the winding +u, +v, -u, -v. Each arc pair joins an axial
 * contact to the corresponding flank in the same transverse chart.
 */
export type HumanArmSketch = readonly [
  datum: "shoulder" | "elbow" | "wrist",
  distanceMm: number,
  front: Contact, positive: Contact, back: Contact, negative: Contact,
  frontPositive: Arc, backPositive: Arc, backNegative: Arc, frontNegative: Arc,
];
