import { ZERO_TUPLE } from "../reference-frames/ZERO_TUPLE";

/**
 * An axial twist added to one joint, keeping its other two angles.
 */
export function addGazeTwist(
  joint: readonly [number, number, number] | undefined,
  twist: number,
): readonly [number, number, number] {
  const base: readonly [number, number, number] = joint ?? ZERO_TUPLE;
  return [base[0], base[1], base[2] + twist];
}
