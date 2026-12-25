import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieStagedLoose,
} from "@automovie/interface";

import { BOUND_ROUNDING } from "./BOUND_ROUNDING";
import { MotionBox } from "./MotionBox";
import { locateLooseStep } from "./locateLooseStep";
import { writeLoosePiece } from "./writeLoosePiece";

/**
 * Enclose all points of a stored block over a part of its time, in the axes in which it is
 * stored, with their greatest speed and acceleration there.
 *
 * Each axis of a point is one cubic between two steps, so its least and greatest value
 * stand at the ends or where it turns back. The speed is bounded by the greatest rate of
 * each axis, and the acceleration by its greatest second rate.
 *
 * @param sides From which side the begin and the end are read.
 */
export function encloseLoose(
  block: IAutoMovieStagedLoose,
  { start, end }: IAutoMovieMotionInterval,
  sides: readonly [AutoMovieCompilerSide, AutoMovieCompilerSide],
): MotionBox {
  const box: MotionBox = new MotionBox();
  const piece: Float64Array = new Float64Array(12);
  const first: number = locateLooseStep(block, start, sides[0]);
  const last: number = Math.max(first, locateLooseStep(block, end, sides[1]));
  for (let at: number = first; at <= last; ++at) {
    const begin: number = block.interval.start + at * block.step;
    const from: number = Math.min(Math.max(0, start - begin), block.step);
    const to: number = Math.min(Math.max(from, end - begin), block.step);
    for (let point: number = 0; point < block.points; ++point) {
      writeLoosePiece(block, at, point, piece);
      let squares: number = 0;
      let bent: number = 0;
      for (let axis: number = 0; axis < 3; ++axis) {
        const place = AutoMovieGeometryCubicPieceOperations.cubicRange(
          piece,
          4 * axis,
          from,
          to,
        );
        const rate = AutoMovieGeometryCubicPieceOperations.cubicRange(
          piece,
          4 * axis,
          from,
          to,
          1,
        );
        box.least[axis] =
          Math.min(box.least[axis]!, place.least - BOUND_ROUNDING * Math.abs(place.least));
        box.most[axis] =
          Math.max(box.most[axis]!, place.greatest + BOUND_ROUNDING * Math.abs(place.greatest));
        squares +=
          Math.max(rate.least * rate.least, rate.greatest * rate.greatest);
        const change = AutoMovieGeometryCubicPieceOperations.cubicRange(
          piece,
          4 * axis,
          from,
          to,
          2,
        );
        bent +=
          Math.max(change.least * change.least, change.greatest * change.greatest);
      }
      if (to > from)
        box.acceleration = Math.max(box.acceleration, Math.sqrt(bent));
      box.speed = Math.max(box.speed, Math.sqrt(squares));
    }
  }
  return box;
}
