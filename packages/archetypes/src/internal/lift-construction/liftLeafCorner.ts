import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ILiftBoxPart } from "./ILiftBoxPart";

/**
 * The least corner of an upright leaf box, in the car's frame.
 */
export function liftLeafCorner(part: ILiftBoxPart): IAutoMovieVector3 {
  const { width, height, depth } = part.geometry.shape;
  const { x, y, z } = part.transform.translation;
  return AutoMovieEngineVector3.create(
    x - width / 2,
    y - height / 2,
    z - depth / 2,
  );
}
