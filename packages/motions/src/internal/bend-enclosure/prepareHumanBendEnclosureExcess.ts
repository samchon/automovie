import type { IHumanBendEnclosureInterval } from "./IHumanBendEnclosureInterval";

/**
 * The least excess `max(0, lo − v, v − hi)` past a reserved interval over every
 * `v` of an interval and its full-turn shifts.
 *
 * @param lo The reserved interval's start, degrees.
 *
 * @param hi The reserved interval's end, degrees.
 *
 * @returns The reader of the least excess, degrees, from the angles, degrees.
 */
export function prepareHumanBendEnclosureExcess(
  lo: number,
  hi: number,
): (interval: IHumanBendEnclosureInterval) => number {
  const aim: number = (lo + hi) / 2;
  return (interval: IHumanBendEnclosureInterval): number => {
    if (interval[1] - interval[0] >= 360) return 0;
    const near: number = Math.round(
      (aim - (interval[0] + interval[1]) / 2) / 360,
    );
    let out: number = Infinity;
    for (let k: number = near - 1; k <= near + 1; ++k) {
      const v: number = Math.min(
        interval[1] + 360 * k,
        Math.max(interval[0] + 360 * k, aim),
      );
      out = Math.min(out, Math.max(0, lo - v, v - hi));
    }
    return out;
  };
}
