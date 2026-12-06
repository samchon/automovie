import { BONE_TARGET_HZ } from "./BONE_TARGET_HZ";
import { ascending } from "./ascending";

/**
 * The distinct bake seconds of a positive duration: an even grid at
 * {@link BONE_TARGET_HZ} with both ends, plus the caller's landmarks.
 */
export function boneTargetTimes(
  duration: number,
  landmarks: readonly number[] = [],
): number[] {
  const count: number = Math.max(2, Math.ceil(duration * BONE_TARGET_HZ) + 1);
  return ascending([
    ...Array.from(
      { length: count },
      (_: unknown, index: number): number => (duration * index) / (count - 1),
    ),
    ...landmarks,
  ]);
}
