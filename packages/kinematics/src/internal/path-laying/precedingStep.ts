/** Last completed transport step in the direction of the walk, including a step at the query. */
export function precedingStep(
  steps: readonly { readonly at: number }[],
  sign: number,
  at: number,
): number {
  let low: number = 0;
  let high: number = steps.length;
  while (high - low > 1) {
    const middle: number = (low + high) >> 1;
    if (sign * (at - steps[middle]!.at) < 0) high = middle;
    else low = middle;
  }
  return low;
}
