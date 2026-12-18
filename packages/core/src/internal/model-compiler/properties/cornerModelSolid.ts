import type {
  IAutoMoviePrimitiveShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import { boxPrimitiveCorners } from "../../primitive-tessellation/boxPrimitiveCorners";
import { radialPrimitiveCorners } from "../../primitive-tessellation/radialPrimitiveCorners";
import type { IModelSolid } from "../IModelSolid";

/** A solid's corners in its own frame; a ball or a capsule has none. */
export function cornerModelSolid(
  solid: IModelSolid,
): readonly IAutoMovieVector3[] {
  if (solid.cell !== null) return solid.cell.points;
  const shape: IAutoMoviePrimitiveShape = (
    solid.geometry as { shape: IAutoMoviePrimitiveShape }
  ).shape;
  if (shape.type === "box") return boxPrimitiveCorners(shape);
  return shape.type === "cylinder" || shape.type === "cone"
    ? radialPrimitiveCorners(shape)
    : [];
}
