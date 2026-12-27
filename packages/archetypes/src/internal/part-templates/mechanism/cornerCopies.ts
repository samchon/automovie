import type { PartMeasure } from "./PartMeasure";
import type { PartPoint } from "./PartPoint";
import { times } from "./times";

/**
 * The places of four equal legs or posts about the middle, by the names of their corners.
 *
 * @param x How far each is from the middle across, metres.
 * @param z How far each is from the middle of the depth, metres.
 * @param y Height of their origins, metres.
 */
export function cornerCopies(
  x: PartMeasure,
  z: PartMeasure,
  y: PartMeasure,
): Readonly<Record<string, PartPoint>> {
  return {
    frontLeft: [x, y, z],
    frontRight: [times(-1, x), y, z],
    rearLeft: [x, y, times(-1, z)],
    rearRight: [times(-1, x), y, times(-1, z)],
  };
}
