import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieModel,
  IAutoMoviePropBox,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { IFurnishingRectPlacement } from "./IFurnishingRectPlacement";
import { planFurnishingRect } from "./planFurnishingRect";
import { projectFurnishingRect } from "./projectFurnishingRect";
import { shiftFurnishingRect } from "./shiftFurnishingRect";

/**
 * Place a model at a room position and heading with its underside on the
 * floor, and project its turned rest box onto XZ.
 *
 * @param model The placed model.
 * @param bounds Its measured rest box.
 * @param x Origin X in metres.
 * @param z Origin Z in metres.
 * @param heading Turn about +Y in degrees.
 * @returns The placement, its origin lifted by the box's underside depth.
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
    rect: shiftFurnishingRect(
      projectFurnishingRect(planFurnishingRect(bounds), rotation),
      x,
      z,
    ),
  };
}
