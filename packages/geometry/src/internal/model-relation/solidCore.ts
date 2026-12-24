import type { IAutoMoviePhysicalShape } from "@automovie/interface";

import { readPhysicalShapeHull } from "../convex-hull/physical-hull/readPhysicalShapeHull";
import { modelSolidCore } from "../model-runtime/modelSolidCore";
import type { ISeparationCore } from "../shape-separation/ISeparationCore";
import { prepareSeparationCore } from "../shape-separation/prepareSeparationCore";
import { prepareSeparationFace } from "../shape-separation/prepareSeparationFace";
import { findFlatNormal } from "./findFlatNormal";

/** Prepare a solid for questions of distance. A painted mark is a face without thickness. */
export function solidCore(shape: IAutoMoviePhysicalShape): ISeparationCore {
  if (shape.kind !== "hull") return prepareSeparationCore(shape);
  const hull = readPhysicalShapeHull(shape);
  const { points } = modelSolidCore(shape);
  return hull.faces.length === 0
    ? prepareSeparationFace(points, findFlatNormal(points), 0)
    : prepareSeparationCore({ ...shape, hull });
}
