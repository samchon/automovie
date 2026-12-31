import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { ICurveKnot } from "../least-work/ICurveKnot";
import { lengthOf } from "../least-work/lengthOf";
import { readKnot } from "../least-work/readKnot";

type Controls = readonly [readonly number[], readonly number[], readonly number[], readonly number[]];

/** Halvings of one span after which it counts as too far. Each brings the controls four times nearer to the cubic. */
const HALVINGS: number = 6;

/**
 * Whether two curves over the same time stay within a distance of each other at every second.
 *
 * Between two neighbouring knots of either curve their difference is one cubic. It lies in the hull
 * of its four Bernstein controls, which follow from its values and rates at both ends.
 *
 * @param allowed Greatest length of the difference of all their numbers taken together.
 */
export function staysNear(
  one: IAutoMovieStagedCurve,
  other: IAutoMovieStagedCurve,
  allowed: number,
): boolean {
  const seconds: readonly number[] = [
    ...new Set([...one.times, ...other.times]),
  ].sort((a, b) => a - b);
  for (let index: number = 1; index < seconds.length; ++index) {
    const [start, end]: readonly [number, number] = [seconds[index - 1]!, seconds[index]!];
    const third: number = (end - start) / 3;
    const from = differ(start, "right");
    const to = differ(end, "left");
    const controls: Controls = [
      from.value,
      from.value.map((value, c) => value + third * from.rate[c]!),
      to.value.map((value, c) => value - third * to.rate[c]!),
      to.value,
    ];
    if (!isWithin(controls, allowed, HALVINGS)) return false;
  }
  return true;

  function differ(second: number, side: "left" | "right"): Pick<ICurveKnot, "value" | "rate"> {
    const a: ICurveKnot = readKnot(one, second, side);
    const b: ICurveKnot = readKnot(other, second, side);
    return {
      value: a.value.map((value, c) => value - b.value[c]!),
      rate: a.rate.map((rate, c) => rate - b.rate[c]!),
    };
  }
}

/** Whether a cubic stays within a length of nothing, by halving it where its controls do not tell. */
function isWithin(controls: Controls, allowed: number, halvings: number): boolean {
  if (controls.every((control) => lengthOf(control) <= allowed)) return true;
  const [a, b, c, d]: Controls = controls;
  // Both ends belong to the cubic itself.
  if (halvings === 0 || lengthOf(a) > allowed || lengthOf(d) > allowed) return false;
  const [ab, bc, cd] = [between(a, b), between(b, c), between(c, d)];
  const [abc, bcd] = [between(ab, bc), between(bc, cd)];
  const middle: readonly number[] = between(abc, bcd);
  return isWithin([a, ab, abc, middle], allowed, halvings - 1) &&
    isWithin([middle, bcd, cd, d], allowed, halvings - 1);
}

function between(a: readonly number[], b: readonly number[]): readonly number[] {
  return a.map((one, c) => (one + b[c]!) / 2);
}
