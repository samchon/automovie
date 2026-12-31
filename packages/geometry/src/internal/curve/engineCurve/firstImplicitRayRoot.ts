import { bracketedNewton } from "../../numeric-search/bracketedSearch/bracketedNewton";
import type { IImplicitRayRead } from "./IImplicitRayRead";
import type { IImplicitRayRoot } from "./IImplicitRayRoot";

/**
 * Find the first root of a function on `[0, reach]`, searching from zero.
 *
 * With a bound K on its second derivative, the function stays within
 * `K t (w - t) / 2` of its chord at `t` in an interval of width `w`, and its
 * slope within `K w / 2` of the chord's slope. The values at both ends and K
 * therefore decide an interval. One whose enclosure leaves out zero is dropped,
 * one whose slope keeps its sign holds at most one root, and any other is
 * halved. So no root before the returned one is missed, however thin the wall.
 * The slope that is read only speeds up the search inside a decided interval.
 *
 * An end of the whole range whose value is within its rounding of zero is a
 * root. An inner place where the function comes that close and turns back is
 * reported as touching, since its values cannot exclude two roots.
 *
 * @param bend The bound K. When it is omitted, an estimate from the reads at the
 *   ends and the middle stands for it, and nothing is proven.
 * @param resolution The least length worth telling apart.
 */
export function firstImplicitRayRoot(
  read: (at: number) => IImplicitRayRead,
  reach: number,
  bend: number | undefined,
  resolution: number,
): IImplicitRayRoot | null {
  interface ISpan {
    from: number;
    to: number;
    first: IImplicitRayRead;
    last: IImplicitRayRead;
  }
  const open: ISpan[] = [
    { from: 0, to: reach, first: read(0), last: read(reach) },
  ];
  while (open.length > 0) {
    const { from, to, first, last } = open.pop()!;
    const width: number = to - from;
    const half: number = width / 2;
    const middle: number = from + half;
    // A stated bound decides from the ends, so the middle is read only to halve.
    let here: IImplicitRayRead | undefined;
    let bound: number;
    if (bend === undefined) {
      here = read(middle);
      bound = estimateBend(first, here, last, half);
    } else bound = bend;
    // The most that the change of the slope moves the value over the interval.
    const turn: number = (bound * width * width) / 2;
    const same: boolean = Math.sign(first.value) === Math.sign(last.value);
    if (same && staysClear(first, last, turn)) continue;
    if (Math.abs(last.value - first.value) > turn + first.noise + last.noise) {
      if (first.value === 0) return { at: from, touching: false };
      if (last.value === 0 || !same)
        return {
          at: bracketedNewton(read, from, to, first.value < 0, resolution),
          touching: false,
        };
      // Both signs agree and the nearer end is within its rounding of zero.
      if (Math.abs(first.value) < Math.abs(last.value))
        return { at: from, touching: from > 0 };
      if (to === reach) return { at: to, touching: false };
      // The next interval starts at this end and tells a crossing from a touch.
      continue;
    }
    if (half <= resolution) return { at: middle, touching: true };
    here ??= read(middle);
    open.push(
      { from: middle, to, first: here, last },
      { from, to: middle, first, last: here },
    );
  }
  return null;
}

/**
 * Whether values of one sign at both ends keep the function off zero between.
 *
 * Below a chord that falls by `d`, the function reaches at most
 * `(turn - d)^2 / (4 turn)` under the lower end. Any chord point mixes both
 * ends, so taking each end's rounding off first covers the rounding of all.
 */
function staysClear(
  first: IImplicitRayRead,
  last: IImplicitRayRead,
  turn: number,
): boolean {
  const a: number = Math.abs(first.value) - first.noise;
  const b: number = Math.abs(last.value) - last.noise;
  const left: number = turn - Math.abs(a - b);
  const sag: number = left <= 0 ? 0 : (left / turn) * (left / 4);
  return Math.min(a, b) > sag;
}

/**
 * Estimate the second derivative from three reads, as twice what they show.
 *
 * They show it directly, and by how far each end lies off the tangent at the
 * middle.
 */
function estimateBend(
  first: IImplicitRayRead,
  here: IImplicitRayRead,
  last: IImplicitRayRead,
  half: number,
): number {
  const rise: number = here.slope * half;
  const off: number = Math.max(
    Math.abs(last.value - here.value - rise),
    Math.abs(first.value - here.value + rise),
  );
  return (
    2 *
    Math.max(
      Math.abs(first.bend),
      Math.abs(here.bend),
      Math.abs(last.bend),
      ((off / half) * 2) / half,
    )
  );
}
