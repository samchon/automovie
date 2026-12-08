import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { ICurve } from "./ICurve";

export function prepareTaut(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  delta: IAutoMovieVector3,
  length: number,
): ICurve {
  const direction: IAutoMovieVector3 = {
    x: delta.x / length,
    y: delta.y / length,
    z: delta.z / length,
  };
  return {
    length,
    taut: true,
    parameter: Infinity,
    lowest: { ...(from.y <= to.y ? from : to) },
    point: (distance: number): IAutoMovieVector3 =>
      distance <= 0
        ? { ...from }
        : distance >= length
          ? { ...to }
          : AutoMovieEngineVector3.add(
              from,
              AutoMovieEngineVector3.scale(direction, distance),
            ),
    tangent: (): IAutoMovieVector3 => ({ ...direction }),
  };
}
