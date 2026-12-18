import type { IAutoMovieModelShapeTube } from "@automovie/interface";

import type { IModelArc } from "./IModelArc";
import { divideModelArc } from "./divideModelArc";

/**
 * Divide the arc a turned shape states, the whole circle when it states none.
 *
 * @throws {Error} Also if the arc runs backwards.
 */
export function divideModelCircle(
  arc: IAutoMovieModelShapeTube.IArc | undefined,
  segments: number,
): IModelArc {
  const { from, to }: IAutoMovieModelShapeTube.IArc = arc ?? { from: 0, to: 360 };
  if (!(to > from))
    throw new Error(`its arc from ${from} to ${to} degrees is no part of a circle`);
  return divideModelArc(from, to, segments);
}
