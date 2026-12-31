/**
 * Map a showing shot's screen second onto a referenced shot or footage source
 * clock with optional trim, playback rate and end behaviour (#8801 G3).
 *
 * Example: `trimStart = 1.5`, `rate = 0.5`, `screenSecond = 2.0` yields
 * `sourceSecond = 2.5`.
 */
export function resolveScreenLayerClock(props: {
  readonly screenSecond: number;
  readonly trimStart?: number;
  readonly trimEnd?: number;
  readonly sourceDuration?: number;
  readonly rate?: number;
  readonly afterEnd: "hold" | "loop" | "dark";
}): {
  readonly active: boolean;
  readonly dark: boolean;
  readonly sourceSecond: number | null;
} {
  const start: number = props.trimStart ?? 0;
  const speed: number = props.rate ?? 1;
  if (
    props.screenSecond === Infinity ||
    props.screenSecond === -Infinity ||
    start < 0 ||
    start === Infinity ||
    speed <= 0 ||
    speed === Infinity
  ) {
    return { active: false, dark: true, sourceSecond: null };
  }
  const end: number | undefined = props.trimEnd ?? props.sourceDuration;
  if (
    end !== undefined &&
    (end === Infinity || end === -Infinity || end <= start)
  ) {
    return { active: false, dark: true, sourceSecond: null };
  }
  const raw: number = start + props.screenSecond * speed;
  if (raw === Infinity || raw === -Infinity) {
    return { active: false, dark: true, sourceSecond: null };
  }

  if (raw < start) {
    if (props.afterEnd === "dark") {
      return { active: false, dark: true, sourceSecond: null };
    }
    if (props.afterEnd === "hold" || end === undefined) {
      return { active: true, dark: false, sourceSecond: start };
    }
    const span: number = end - start;
    const offset: number = raw - start;
    if (
      span <= 0 ||
      span === Infinity ||
      offset === Infinity ||
      offset === -Infinity
    ) {
      return { active: false, dark: true, sourceSecond: null };
    }
    const wrapped: number = start + (((offset % span) + span) % span);
    return { active: true, dark: false, sourceSecond: wrapped };
  }

  if (end !== undefined) {
    if (raw >= end) {
      if (props.afterEnd === "dark") {
        return { active: false, dark: true, sourceSecond: null };
      }
      if (props.afterEnd === "hold") {
        return { active: true, dark: false, sourceSecond: end };
      }
      const span: number = end - start;
      const offset: number = raw - start;
      if (
        span <= 0 ||
        span === Infinity ||
        offset === Infinity ||
        offset === -Infinity
      ) {
        return { active: false, dark: true, sourceSecond: null };
      }
      const wrapped: number = start + (((offset % span) + span) % span);
      return { active: true, dark: false, sourceSecond: wrapped };
    }
  }

  return { active: true, dark: false, sourceSecond: raw };
}
