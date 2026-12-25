/**
 * Measured pores of the face: how many lie on a square centimetre, their mean area in square
 * millimetres and their greatest depth in millimetres.
 *
 * @reference J Cosmet Dermatol, doi:10.1111/jocd.16795, PMC11755000
 */
export const HUMAN_PORE: Readonly<Record<"areaMm2" | "depthMm" | "perSquareCm", number>> = {
  perSquareCm: 10.99,
  areaMm2: 0.1186,
  depthMm: 0.0249,
};
