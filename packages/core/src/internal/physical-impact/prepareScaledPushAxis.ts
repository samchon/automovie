/*
 * Scale one input deflection down the recoil chain. An absent or zero push is
 * represented as `null`, the pose model's resting axis, so a zero-excluding ROM
 * does not drag an untouched axis to its minimum and the resulting pose remains
 * legal under the same validator. A non-zero deflection stays explicit for the
 * shared whole-joint ROM clamp.
 */
export function prepareScaledPushAxis(
  scale: number,
): (value: number | null) => number | null {
  return (value: number | null): number | null => {
    if (value === null) return null;
    const scaled: number = value * scale;
    return scaled === 0 ? null : scaled;
  };
}
