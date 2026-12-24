/**
 * Steps per unit of a movement shape's stored offsets.
 *
 * - Positions: `2^20` per metre. Every whole step within 16 m is a binary32
 *   number, and rounding moves a vertex by at most `sqrt(3) / 2^21` m, 0.83 µm.
 * - Normals: `16383.5`, signed 16-bit steps over `[-2, 2]`.
 */
export function skinShapeSteps(key: "positions" | "normals"): number {
  return key === "positions" ? 1_048_576 : 16_383.5;
}
