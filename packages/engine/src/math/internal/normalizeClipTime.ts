/*
 * Prepare the clamp or wrap of seconds into the clip duration. A nonpositive
 * duration reads at zero.
 */
export function prepareNormalizeClipTime(
  duration: number,
  loop: boolean,
): (t: number) => number {
  if (duration <= 0) return (): number => 0;
  if (loop)
    return (t: number): number => {
      const remainder: number = t % duration;
      return remainder < 0 ? remainder + duration : remainder;
    };
  return (t: number): number => Math.min(duration, Math.max(0, t));
}
