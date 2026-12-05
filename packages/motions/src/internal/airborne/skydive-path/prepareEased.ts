/**
 * Prepare the distance share of a speed eased from one value to another by
 * minimum jerk, per unit time, at a ratio u of the easing.
 */
export function prepareEased(from: number, to: number): (u: number) => number {
  const change: number = to - from;
  return (u: number): number => {
    const w: number = Math.max(0, Math.min(1, u));
    return from * w + change * (2.5 * w ** 4 - 3 * w ** 5 + w ** 6);
  };
}
