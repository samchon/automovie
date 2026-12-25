import { EXCAVATOR_LENGTHS } from "./EXCAVATOR_LENGTHS";

/**
 * Boom, stick and bucket for a place of the teeth, by the law of cosines.
 *
 * Three hinges in one plane have one answer when the stick hangs below the line
 * from the pivot to its far end, and the ranges of the machine allow no other.
 *
 * @param radius Metres from the axis of the swing at scale 1.
 * @param height Metres above the ground at scale 1.
 * @param pitch Degrees of the bucket above the level.
 * @returns Degrees.
 */
export function readExcavatorAngles(radius: number, height: number, pitch: number): {
  readonly boom: number;
  readonly stick: number;
  readonly bucket: number;
} {
  const { ahead, height: pivot, boom: a, stick: b, bucket: c } = EXCAVATOR_LENGTHS;
  const slope: number = (pitch * Math.PI) / 180;
  const level: number = radius - ahead - c * Math.cos(slope);
  const rise: number = height - pivot - c * Math.sin(slope);
  const fold: number = -Math.acos((level ** 2 + rise ** 2 - a ** 2 - b ** 2) / (2 * a * b));
  const lift: number = Math.atan2(rise, level) - Math.atan2(b * Math.sin(fold), a + b * Math.cos(fold));
  const degrees = (angle: number): number => (angle * 180) / Math.PI;
  return { boom: degrees(lift), stick: degrees(fold), bucket: pitch - degrees(lift) - degrees(fold) };
}
