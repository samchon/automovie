/**
 * Blend one joint toward a gaze's angles: each of its clinical flexion,
 * abduction and twist moves from its own (zero where the posture holds none)
 * toward the asked angle by the weight.
 * Parameter joint: The joint's own angles.
 * Parameter flexion: The asked flexion, clinical degrees.
 * Parameter abduction: The asked abduction, clinical degrees.
 * Parameter twist: The asked twist, clinical degrees.
 * Parameter weight: How far toward the asked angles, in [0, 1].
 * Returns: The blended angles.
 */
export function blendGazeJoint(
  joint: readonly [number, number, number] | undefined,
  flexion: number,
  abduction: number,
  twist: number,
  weight: number,
): readonly [number, number, number] {
  const base: readonly [number, number, number] = joint ?? [0, 0, 0];
  return [
    base[0] + (flexion - base[0]) * weight,
    base[1] + (abduction - base[1]) * weight,
    base[2] + (twist - base[2]) * weight,
  ];
}
