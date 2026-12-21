/**
 * Compute order-`k` finite differences of a noisy imported external capture
 * signal and subtract a reflect-padded odd-window boxcar moving average to
 * isolate high-frequency jitter without penalizing smooth deliberate motion.
 *
 * Strictly for external mocap/video adoption — never applied to deterministic
 * authored motions.
 *
 * Ported from google/GNM commit `786bc242b0c37c40009c585baf5de4a3ee1c4539`
 * (`gnm/prediction/fitter/losses/temporal.py:412-447`,
 * `_sliding_window_average` and `temporal_difference_loss`, Apache-2.0).
 */
export function highPassBoxcarDifference(
  values: readonly number[],
  order: number,
  windowLength: number,
): number[] {
  if (!Number.isInteger(order) || order < 1)
    throw new RangeError(`order must be an integer >= 1, got ${order}.`);
  if (
    !Number.isInteger(windowLength) ||
    windowLength < 1 ||
    (windowLength > 1 && windowLength % 2 === 0)
  )
    throw new RangeError(
      `windowLength must be 1 or an odd integer > 1, got ${windowLength}.`,
    );
  if (values.length <= order) return [];

  let diff: number[] = [...values];
  for (let step: number = 0; step < order; ++step) {
    const next: number[] = new Array<number>(diff.length - 1);
    for (let i: number = 0; i < next.length; ++i) {
      next[i] = diff[i + 1]! - diff[i]!;
    }
    diff = next;
  }

  const length: number = diff.length;
  if (windowLength === 1 || length <= 1) return diff;

  const half: number = Math.min(Math.floor(windowLength / 2), length - 1);
  const effectiveWindow: number = 2 * half + 1;
  const reflectIndex = (index: number): number => {
    if (index < 0) return -index;
    if (index >= length) return 2 * (length - 1) - index;
    return index;
  };

  const highPass: number[] = new Array<number>(length);
  for (let i: number = 0; i < length; ++i) {
    let sum: number = 0;
    for (let offset: number = -half; offset <= half; ++offset) {
      sum += diff[reflectIndex(i + offset)]!;
    }
    highPass[i] = diff[i]! - sum / effectiveWindow;
  }
  return highPass;
}
