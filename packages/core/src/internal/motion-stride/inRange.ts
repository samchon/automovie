/** Admit a closed box boundary within floating-point roundoff. */
export function inRange(
  value: number,
  nominal: number,
  deviation: number,
): boolean {
  const roundoff: number =
    Number.EPSILON * Math.max(1, Math.abs(nominal), deviation);
  return Math.abs(value - nominal) <= deviation + roundoff;
}
