import { sum } from "../authored-measures/sum";
import type { IObjectPart } from "./IObjectPart";
import { product } from "./product";

/**
 * Two turns as one: a thing takes its own turn first and is then turned with the object's axes.
 *
 * @param outer The later turn, about the axes of the object.
 * @param own The first turn.
 */
export function composedTurn(outer: IObjectPart.Turn, own: IObjectPart.Turn): IObjectPart.Turn {
  const [ax, ay, az, aw] = outer;
  const [bx, by, bz, bw] = own;
  return [
    total([1, aw, bx], [1, ax, bw], [1, ay, bz], [-1, az, by]),
    total([1, aw, by], [-1, ax, bz], [1, ay, bw], [1, az, bx]),
    total([1, aw, bz], [1, ax, by], [-1, ay, bx], [1, az, bw]),
    total([1, aw, bw], [-1, ax, bx], [-1, ay, by], [-1, az, bz]),
  ];
}

type Measure = IObjectPart.Measure;

/** The sum of signed products, without those that are always 0. */
function total(...terms: readonly (readonly [1 | -1, Measure, Measure])[]): Measure {
  const kept: readonly Measure[] = terms
    .filter(([, left, right]) => left !== 0 && right !== 0)
    .map(([sign, left, right]) => product<string>(sign, left, right));
  return kept.length === 0 ? 0 : kept.reduce((left, right) => sum<string>(left, right));
}
