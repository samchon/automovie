import type { IInterval } from "./IInterval";
import type { ILine } from "./ILine";
import { builtSpaceContainmentSlack } from "./builtSpaceContainmentSlack";
import { within } from "./within";

/**
 * The part of an interval along a line that every given half-plane admits,
 * with the containment slack, or null when none does.
 */
export function clipInterval(
  line: ILine,
  interval: IInterval,
  lines: readonly ILine[],
): IInterval | null {
  let clipped: IInterval | null = interval;
  for (const other of lines) {
    if (clipped === null) return null;
    // Along the line, `other` reads `rate * s + start <= other.e + slack`.
    const rate: number = other.a * line.dx + other.b * line.dz;
    const start: number = other.a * line.x0 + other.b * line.z0;
    const room: number = other.e + builtSpaceContainmentSlack - start;
    if (rate === 0) {
      if (room < 0) return null;
    } else if (rate > 0) clipped = within(clipped, -Infinity, room / rate);
    else clipped = within(clipped, room / rate, Infinity);
  }
  return clipped;
}
