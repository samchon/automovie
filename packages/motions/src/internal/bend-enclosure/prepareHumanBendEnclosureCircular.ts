import type { IHumanBendEnclosureInterval } from "./IHumanBendEnclosureInterval";

/**
 * The least distance, degrees, from an angle to an interval and its full-turn
 * shifts.
 *
 * @param interval The interval, degrees.
 *
 * @returns The reader of the distance from an angle, degrees; 0 for an interval
 * of a full turn or more.
 */
export function prepareHumanBendEnclosureCircular(
  interval: IHumanBendEnclosureInterval,
): (angle: number) => number {
  const least: number = interval[0];
  const width: number = interval[1] - least;
  if (width >= 360) return (): number => 0;
  return (angle: number): number => {
    const offset: number = (((angle - least) % 360) + 360) % 360;
    return offset <= width ? 0 : Math.min(offset - width, 360 - offset);
  };
}
