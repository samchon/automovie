/**
 * The armscye's four landmarks on f1's skin, mm in the thorax's frame: the skin straight above the shoulder joint, the axillary
 * slit's front and back upper ends, and its apex (ISO 8559-1's shoulder point, armpit front and back fold points and armpit point;
 * construction.md, Ports). They are f1's traced points moved onto the skin, read by `FamilyConicJoints.ts --armscye-landmarks` from
 * `test/src/reference-conics/FamilyConicLoop.ts`, whose surface clips the trunk's and the arm's fits. Stored in the thorax's frame
 * they ride the thorax; a law that places them for a person from her measures is not written yet.
 */
export const HUMAN_F1_ARMSCYE_LANDMARKS_MM: readonly (readonly [number, number, number])[] = [
  [-59.46, -8.85, 142.22],
  [-19.76, -109.62, 156.58],
  [-105.96, -109.42, 161.62],
  [-65.15, -139.0, 148.03],
];
