import type { IInterval } from "./IInterval";
import type { ILine } from "./ILine";
import type { ISliceWindow } from "./ISliceWindow";
import { clipInterval } from "./clipInterval";
import { within } from "./within";

/**
 * The part of a line every half-plane admits and the window holds, or null.
 */
export function clipLine(
  line: ILine,
  lines: readonly ILine[],
  window: ISliceWindow,
): IInterval | null {
  let interval: IInterval | null = clipInterval(
    line,
    { lo: -Infinity, hi: Infinity },
    lines.filter((other: ILine): boolean => other !== line),
  );
  for (const [origin, step, min, max] of [
    [line.x0, line.dx, window.min.x, window.max.x],
    [line.z0, line.dz, window.min.z, window.max.z],
  ] as const) {
    if (interval === null) return null;
    if (step === 0) {
      if (origin < min || origin > max) return null;
      continue;
    }
    const first: number = (min - origin) / step;
    const second: number = (max - origin) / step;
    interval = within(
      interval,
      Math.min(first, second),
      Math.max(first, second),
    );
  }
  return interval;
}
