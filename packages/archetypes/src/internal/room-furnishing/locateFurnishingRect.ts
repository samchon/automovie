import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieModel,
  IAutoMoviePropBox,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { IFurnishingRectPlacement } from "./IFurnishingRectPlacement";
import { shiftFurnishingRect } from "./shiftFurnishingRect";
import { projectFurnishingRect } from "./projectFurnishingRect";
import { planFurnishingRect } from "./planFurnishingRect";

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
export function locateFurnishingRect(
  model: IAutoMovieModel,
  bounds: IAutoMoviePropBox,
  x: number,
  z: number,
  heading: number,
): IFurnishingRectPlacement {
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
    rect: shiftFurnishingRect(projectFurnishingRect(planFurnishingRect(bounds), rotation), x, z),
  };
}
