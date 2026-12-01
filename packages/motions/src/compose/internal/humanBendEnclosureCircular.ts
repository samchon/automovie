import type { IHumanBendEnclosureInterval } from "./IHumanBendEnclosureInterval";

/*
 * The least distance, degrees, from an angle to an interval and its full-turn
 * shifts.
 * Parameter angle: The angle, degrees.
 * Parameter interval: The interval, degrees.
 * Returns: The distance; 0 for an interval of a full turn or more.
 */
export function humanBendEnclosureCircular(angle: number, interval: IHumanBendEnclosureInterval): number {
  const width: number = interval[1] - interval[0];
  if (width >= 360) return 0;
  const offset: number = (((angle - interval[0]) % 360) + 360) % 360;
  return offset <= width ? 0 : Math.min(offset - width, 360 - offset);
}
