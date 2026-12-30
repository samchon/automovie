import type { IAutoMovieModelShapePath, IAutoMovieVector3 } from "@automovie/interface";

import { tanBinary64 } from "../binary64/binary64Operations";
import { lineTurn } from "../model-runtime/lineTurn";
import { addScaled, cross, dot, length, normalize, subtract } from "../vectors/vector3";

/**
 * A quadratic in the rotating frame of a chord. A taut line from the tip
 * to a slider turns the chord by theta. In local axes the slope at the
 * root must therefore be -tan(theta) to stay level in the support frame.
 * The two endpoint positions and that slope determine the quadratic.
 */
export function fixedEndPath(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  { pull, travel, offset, segments }: IAutoMovieModelShapePath.IFixedEnds,
): IAutoMovieVector3[] {
  if (!Number.isInteger(segments) || segments < 1 || segments >= 0xffffffff || offset < 0)
    throw new RangeError("A fixed-end path needs a whole bar count and nonnegative offset");
  const chord = subtract(to, from);
  const direction = normalize(pull);
  const reach = length(cross(chord, direction));
  if (!(reach > 0) || length(cross(normalize(chord), direction)) === 0)
    throw new RangeError("The pull must be independent of the chord");
  const rise = dot(chord, direction);
  // The arm and slider base in the support plane are (reach, rise)
  // and (-offset, rise). Scale together before forming dot products.
  const scale = Math.max(reach, Math.abs(rise), offset, Math.abs(travel));
  const x = reach / scale;
  const y = rise / scale;
  const d = offset / scale;
  const turn = lineTurn({
    initial: y * y - d * x,
    transverse: y * (x + d),
    along: y,
    across: x,
    rise: y,
  }, travel / scale);
  if (!(Math.abs(turn) < Math.PI / 2))
    throw new RangeError("The fixed-end path would turn back at its root");
  const bend = rise + reach * tanBinary64(turn);
  const points: IAutoMovieVector3[] = [from];
  for (let i = 1; i < segments; ++i) {
    const t = i / segments;
    points.push(addScaled(addScaled(from, chord, t), direction, -t * (1 - t) * bend));
  }
  points.push(to);
  return points;
}
