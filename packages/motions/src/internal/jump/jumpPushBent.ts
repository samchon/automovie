/**
 * An elbow's angles with its gap from the rule added.
 */
export function jumpPushBent(
  lower: readonly [number, number, number],
  gap: number,
): readonly [number, number, number] {
  return gap === 0 ? lower : [lower[0] + gap, lower[1], lower[2]];
}
