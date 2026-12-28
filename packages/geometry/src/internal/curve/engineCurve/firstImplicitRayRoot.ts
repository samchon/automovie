import { bracketedNewton } from "../../numeric-search/bracketedSearch/bracketedNewton";
import type { IImplicitRayRead } from "./IImplicitRayRead";
import type { IImplicitRayRoot } from "./IImplicitRayRoot";

/**
 * Find the first root of a function on `[0, reach]`, searching from zero.
 *
 * With a bound K on its second derivative, a read at the middle of an interval of
 * half length h encloses the function by `|slope| h + K h^2 / 2` and its slope by
 * `K h` (Taylor's theorem; the interval search of Moore, Kearfott and Cloud 2009,
 * chapter 8). An interval whose enclosure leaves out zero is dropped, one whose
 * slope keeps its sign holds at most one root, and any other is halved. So no
 * root before the returned one is missed, however thin the wall.
 *
 * @param bend The bound K. When it is omitted, twice the largest second
 *   derivative read at the ends and the middle stands for it, and nothing is
 *   proven.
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
    const half: number = (to - from) / 2;
    const middle: number = from + half;
    const here: IImplicitRayRead = read(middle);
    const bound: number =
      bend ??
      2 * Math.max(Math.abs(first.bend), Math.abs(here.bend), Math.abs(last.bend));
    if (
      Math.abs(here.value) >
      Math.abs(here.slope) * half + (bound * half * half) / 2 + here.noise
    )
      continue;
    if (Math.abs(here.slope) > bound * half) {
      if (first.value === 0) return { at: from, touching: false };
      if (last.value !== 0 && Math.sign(first.value) === Math.sign(last.value))
        continue;
      return {
        at: bracketedNewton(read, from, to, first.value < 0, resolution),
        touching: false,
      };
    }
    if (half <= resolution) return { at: middle, touching: true };
    open.push(
      { from: middle, to, first: here, last },
      { from, to: middle, first, last: here },
    );
  }
  return null;
}
