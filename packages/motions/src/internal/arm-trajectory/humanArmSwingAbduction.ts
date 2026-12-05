/**
 * An upper arm's abduction, degrees; 0 where the posture sets none.
 */
function abduction(
  upper: readonly [number, number, number] | undefined,
): number {
  return upper?.[1] ?? 0;
}

export { abduction as humanArmSwingAbduction };
