import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureRange } from "./IMeasureRange";
import type { ITrackEnd } from "./ITrackEnd";
import { instantRange } from "./instantRange";
import { readTurnVector } from "./readTurnVector";
import { scaleRange } from "./scaleRange";
import { turnOtherWay } from "./turnOtherWay";

/**
 * Read one component of the rotation vector from the first frame to the second, in degrees.
 *
 * A rotation has two vectors, `r` and one that turns the other way round. The one that lies nearer
 * to the reading before is meant, so a component does not jump at half a turn. The first reading takes
 * the one whose component lies nearer to what is asked, and the shorter one else.
 *
 * @param before The vector of the reading before, radians, or `null`.
 * @param asked The least and the greatest value that is asked at the begin, radians, or `null`.
 * @param factor Degrees of one radian.
 */
export function readTurnComponent(
  { axes }: ITrackEnd,
  axis: 0 | 1 | 2,
  before: Float64Array | null,
  asked: readonly [number, number] | null,
  factor: number,
): IMeasureRange | IMeasureOpen {
  const vector: Float64Array = before === null
    ? firstVector(axes, axis, asked)
    : readTurnVector(axes, before);
  const jump: number = before === null
    ? 0
    : Math.sqrt(
        vector.reduce((sum, one, index) => sum + (one - before[index]!) ** 2, 0),
      );
  // Behind a whole turn both vectors begin anew, and none of them goes on from the one before.
  return jump > Math.PI
    ? { type: "open", missing: "a turn below a whole one", halve: true }
    : scaleRange(instantRange(vector[axis]!, vector), factor);
}

function firstVector(
  axes: Float64Array,
  axis: 0 | 1 | 2,
  asked: readonly [number, number] | null,
): Float64Array {
  const short: Float64Array = readTurnVector(axes, null);
  if (asked === null) return short;
  const long: Float64Array = turnOtherWay(short);
  const miss = (one: Float64Array): number => Math.max(
    0,
    asked[0] - one[axis]!,
    one[axis]! - asked[1],
  );
  return miss(long) < miss(short) ? long : short;
}
