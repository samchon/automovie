
/** Collect the interior quarter-cycle instants of the held stance bouncing `rate` times a second. */
export function readHumanGuardBounceTimes(
  start: number,
  end: number,
  bounce: boolean,
  rate: number,
): number[] {
  const quarter: number = 1 / (4 * rate);
  const times: number[] = [];
  if (!bounce) return times;
  for (let t: number = start + quarter; t < end; t += quarter) times.push(t);
  return times;
}
