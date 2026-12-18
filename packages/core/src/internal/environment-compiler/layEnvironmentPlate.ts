import type {
  IAutoMovieModelPart,
  IAutoMovieRegionTriangulation,
} from "@automovie/interface";

import { emitPlanarRegionPrism } from "../planar-region/emitPlanarRegionPrism";

/**
 * A level solid over an area of the plan.
 *
 * @param id The part's id.
 * @param region The area, whose `y` is the plan's `Z`.
 * @param bottom Height of its underside, metres.
 * @param thickness Its thickness, metres; above zero.
 */
export function layEnvironmentPlate(
  id: string,
  region: IAutoMovieRegionTriangulation,
  bottom: number,
  thickness: number,
): Pick<IAutoMovieModelPart, "id" | "geometry" | "transform"> {
  return {
    id,
    geometry: { type: "mesh", mesh: emitPlanarRegionPrism(region, thickness) },
    transform: {
      translation: { x: 0, y: bottom + thickness / 2, z: 0 },
      // A quarter turn about +X lays the region's +Y along the plan's +Z.
      rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
      scale: { x: 1, y: 1, z: 1 },
    },
  };
}
