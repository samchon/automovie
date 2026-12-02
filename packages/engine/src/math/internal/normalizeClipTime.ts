/*
 * Prepare the clamp, wrap or reflection of seconds into the clip duration. A
 * nonpositive duration reads at zero.
 */
export function prepareNormalizeClipTime(
  duration: number,
  loop: "none" | "repeat" | "mirror",
): (t: number) => number {
  if (duration <= 0) return (): number => 0;
  if (loop === "repeat")
    return (t: number): number => {
      const remainder: number = t % duration;
      return remainder < 0 ? remainder + duration : remainder;
    };
  if (loop === "mirror") {
    const period: number = 2 * duration;
    return (t: number): number => {
      const remainder: number = t % period;
      const wrapped: number = remainder < 0 ? remainder + period : remainder;
      return wrapped <= duration ? wrapped : period - wrapped;
    };
  }
  return (t: number): number => Math.min(duration, Math.max(0, t));
}
