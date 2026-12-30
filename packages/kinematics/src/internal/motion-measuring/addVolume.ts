import { directedSum } from "./boundDifference";

/** Sum both endpoints outwards, leaving an exactly representable sum unchanged. */
export function addVolume(
  total: readonly [number, number],
  part: readonly [number, number],
): readonly [number, number] {
  return [directedSum(total[0], part[0], false), directedSum(total[1], part[1], true)];
}

