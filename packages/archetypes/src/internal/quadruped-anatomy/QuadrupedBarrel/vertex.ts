import type { IWrap } from "./IWrap";
import { SIDES } from "./SIDES";

/**
 * A ring vertex's direction on the unit circle: index zero is the `+X` flank
 * and a quarter of `SIDES` the second semi-axis, so the extremes are exact.
 *
 * @param j The vertex's index, from zero to `SIDES` exclusive.
 * @returns Its lateral and second coordinates on the unit circle.
 */
export function vertex(j: number): IWrap {
  const quarter: number = SIDES / 4;
  const turn: number = j % quarter;
  const angle: number = (turn * Math.PI) / (2 * quarter);
  const c: number = turn === 0 ? 1 : Math.cos(angle);
  const s: number = turn === 0 ? 0 : Math.sin(angle);
  const quadrant: number = Math.floor(j / quarter);
  const [across, along]: [number, number] =
    quadrant === 0
      ? [c, s]
      : quadrant === 1
        ? [-s, c]
        : quadrant === 2
          ? [-c, -s]
          : [s, -c];
  return { across, along };
}
