/**
 * Prepare the linear blend between two neighbouring rows' values, read by the
 * share of the way from the first row's speed to the second's.
 */
export function prepareBlendQuadrupedTiming(
  from: number,
  to: number,
): (share: number) => number {
  const span: number = to - from;
  return (share: number): number => from + span * share;
}
