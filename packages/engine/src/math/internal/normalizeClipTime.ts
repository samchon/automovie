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
      const remainder: number = Math.abs(t) % period;
      return mirrorTime(remainder, duration);
    };
  }
  return (t: number): number => Math.min(duration, Math.max(0, t));
}

interface IMirrorClipTime {
  time: number;
  reversedFromLeft: boolean;
}

/* Fold a mirror loop and report the direction immediately before its instant. */
export function prepareMirrorClipTime(
  duration: number,
): (t: number) => IMirrorClipTime {
  if (duration <= 0)
    return (): IMirrorClipTime => ({ time: 0, reversedFromLeft: false });
  const period: number = 2 * duration;
  return (t: number): IMirrorClipTime => {
    const remainder: number = Math.abs(t) % period;
    return {
      time: mirrorTime(remainder, duration),
      reversedFromLeft:
        remainder === 0 ||
        (t < 0 ? remainder < duration : remainder > duration),
    };
  };
}

function mirrorTime(remainder: number, duration: number): number {
  return remainder <= duration ? remainder : duration - (remainder - duration);
}
