/**
 * The whole number of repeats that comes nearest to a rate in a stretch of time.
 *
 * @param perMinute Repeats a minute.
 * @param seconds How long they go on.
 * @returns The number, one at least.
 *
 * @todo Waits for the engine to repeat a movement at a rate through its window. Then
 *   the rate is declared as it is and nothing is counted here.
 */
export function pacedCount(perMinute: number, seconds: number): number {
  return Math.max(1, Math.round((perMinute * seconds) / 60));
}
