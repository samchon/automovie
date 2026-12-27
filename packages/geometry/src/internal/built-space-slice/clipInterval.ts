import { weldDistance } from "../mesh-topology/weldDistance";
import type { IInterval } from "./IInterval";
import type { ILine } from "./ILine";
import { within } from "./within";

/**
 * The part of an interval along a line that every given half-plane admits,
 * within the rounding of the places on it, or null when none does.
 *
 * @param interval Both ends are finite.
 */
export function clipInterval(
  line: ILine,
  interval: IInterval,
  lines: readonly ILine[],
): IInterval | null {
  const reach: number = Math.abs(line.x0) + Math.abs(line.z0) +
    Math.max(Math.abs(interval.lo), Math.abs(interval.hi));
  let clipped: IInterval | null = interval;
  for (const other of lines) {
    if (clipped === null) return null;
    // Along the line, `other` reads `rate * s + start <= other.e + slack`.
    const rate: number = other.a * line.dx + other.b * line.dz;
    const start: number = other.a * line.x0 + other.b * line.z0;
    const room: number = other.e + weldDistance(Math.abs(other.e) + reach) -
      start;
    if (rate === 0) {
      if (room < 0) return null;
    } else if (rate > 0) clipped = within(clipped, -Infinity, room / rate);
    else clipped = within(clipped, room / rate, Infinity);
  }
  return clipped;
}
