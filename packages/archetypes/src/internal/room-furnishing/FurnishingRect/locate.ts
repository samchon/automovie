import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieModel,
  IAutoMoviePropBox,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { IPlacement } from "./IPlacement";
import { shift } from "./shift";
import { project } from "./project";
import { plan } from "./plan";

/**
 * Place a model at a room position and heading with its underside on the
 * floor, and project its turned rest box onto XZ.
 * Parameter model: The placed model.
 * Parameter bounds: Its measured rest box.
 * Parameter x: Origin X in metres.
 * Parameter z: Origin Z in metres.
 * Parameter heading: Turn about +Y in degrees.
 * Returns: The placement, its origin lifted by the box's underside depth.
 */
export function locate(
  model: IAutoMovieModel,
  bounds: IAutoMoviePropBox,
  x: number,
  z: number,
  heading: number,
): IPlacement {
  const rotation: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
      heading % 360,
    );
  return {
    model,
    bounds,
    x,
    y: -bounds.min.y,
    z,
    rotation,
    rect: shift(project(plan(bounds), rotation), x, z),
  };
}
