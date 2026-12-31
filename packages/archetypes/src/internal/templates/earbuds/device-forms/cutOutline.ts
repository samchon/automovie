import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";

type Measure = IObjectPart.Measure;

/**
 * A rectangle about a middle with its four corners cut, counterclockwise.
 *
 * @param half Half its size along the first and the second axis, metres.
 * @param cut Length cut from every side at a corner, metres.
 * @param middle Its middle; the origin when absent.
 */
export function cutOutline(
  half: readonly [Measure, Measure],
  cut: Measure,
  middle: readonly [Measure, Measure] = [0, 0],
): readonly (readonly [Measure, Measure])[] {
  const [a, b] = half;
  const [inner, low] = [MEASURE.less(a, cut), MEASURE.less(b, cut)];
  const corner = (x: Measure, y: Measure, right: 1 | -1, up: 1 | -1): readonly [Measure, Measure] => [
    MEASURE.plus(middle[0], MEASURE.times(right, x)),
    MEASURE.plus(middle[1], MEASURE.times(up, y)),
  ];
  return [
    corner(a, low, 1, 1),
    corner(inner, b, 1, 1),
    corner(inner, b, -1, 1),
    corner(a, low, -1, 1),
    corner(a, low, -1, -1),
    corner(inner, b, -1, -1),
    corner(inner, b, 1, -1),
    corner(a, low, 1, -1),
  ];
}
