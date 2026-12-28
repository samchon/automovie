import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";

type Measure = IObjectPart.Measure;

const { plus, times, over, root } = MEASURE;

/**
 * The shortest turn of `+Y` to a way, and the length of that way.
 *
 * @param way From one place to another one that does not lie straight below it, metres.
 */
export function turnAlong(way: IObjectPart.Point): {
  readonly length: Measure;
  readonly turn: IObjectPart.Turn;
} {
  const [x, y, z] = way;
  const length: Measure = root(plus(times(x, x), times(y, y), times(z, z)));
  // It is (z, 0, -x, 1 + y) of the way at length 1, made a unit quaternion.
  const whole: Measure = plus(length, y);
  const norm: Measure = root(times(2, times(length, whole)));
  return {
    length,
    turn: [over(z, norm), 0, over(times(-1, x), norm), over(whole, norm)],
  };
}
