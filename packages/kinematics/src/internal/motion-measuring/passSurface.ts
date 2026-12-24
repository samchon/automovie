import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISurfacePoints } from "./ISurfacePoints";
import type { ITrackEnd } from "./ITrackEnd";
import { directSlip } from "./directSlip";
import { touchSurface } from "./touchSurface";

/**
 * Tell how fast the second surface of a relation passes the first one where both touch.
 *
 * It is the speed of the bodies' own points there and not that of the point of touch, which
 * wanders over both. So a surface that rolls has none, and one that turns on the spot has
 * its radius times the turn.
 *
 * @param end The round side as the flat one sees it.
 * @param first Whether the round side is the first one.
 * @returns Metres per second along `x` and `z` of the relation.
 */
export function passSurface({ placeRate, axes, axesRate }: ITrackEnd, round: ISurfacePoints, first: boolean): readonly [x: number, z: number] {
  const normal: IAutoMovieVector3 = { x: axes[1]!, y: axes[4]!, z: axes[7]! };
  const touch: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(touchSurface(round, normal), normal, -round.radius);
  const along = (values: Float64Array, { x, y, z }: IAutoMovieVector3, row: 0 | 2): number => x * values[row]! + y * values[3 + row]! + z * values[6 + row]!;
  const rolls: IAutoMovieVector3 | null = round.rolls && { x: along(axes, round.rolls, 0), y: 0, z: along(axes, round.rolls, 2) };
  return directSlip([placeRate[0]! + along(axesRate, touch, 0), placeRate[2]! + along(axesRate, touch, 2)], rolls, first);
}
