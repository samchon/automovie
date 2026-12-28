import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";

type Measure = IObjectPart.Measure;

const { plus, less, times, root } = MEASURE;

/**
 * The length of a whole ellipse by Ramanujan's first approximation, by which a band or a cord bent
 * along one takes its part of a mass.
 *
 * It is off by less than a thousandth while neither half axis is more than four times the other.
 *
 * @param a One half axis, metres.
 * @param b The other half axis, metres.
 */
export function ellipseLength(a: Measure, b: Measure): Measure {
  const mixed: Measure = root(times(plus(times(3, a), b), plus(a, times(3, b))));
  return times(Math.PI, less(times(3, plus(a, b)), mixed));
}
