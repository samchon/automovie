import type { IAutoMovieVector3 } from "@automovie/interface";

import { castRayHierarchy } from "../mesh-ray-query/castRayHierarchy";
import type { IRayHierarchy } from "../spatial-search/IRayHierarchy";
import { buildRayHierarchy } from "../spatial-search/buildRayHierarchy";
import { addScaled } from "../vectors/vector3/addScaled";
import { cross } from "../vectors/vector3/cross";
import { normalize } from "../vectors/vector3/normalize";
import { subtract } from "../vectors/vector3/subtract";
import type { ISurfaceLineBody } from "./ISurfaceLineBody";
import { prepareTriangleSheet } from "./prepareTriangleSheet";

/** Prepare triangles, nine numbers each, counterclockwise from outside. */
export function prepareTriangleLine(corners: Float64Array): ISurfaceLineBody {
  const hierarchy: IRayHierarchy = buildRayHierarchy(
    corners,
    Uint32Array.from({ length: corners.length / 3 }, (_, corner) => corner),
  );
  const cast = castRayHierarchy(hierarchy);
  const corner = (at: number): IAutoMovieVector3 => ({
    x: corners[at]!,
    y: corners[at + 1]!,
    z: corners[at + 2]!,
  });
  return {
    crossings: (from, along, start) => {
      const { x, y, z }: IAutoMovieVector3 = addScaled(from, along, start);
      return cast.allHits([x, y, z], [along.x, along.y, along.z], Infinity).map(
        ({ distance, triangle }) => {
          const one: IAutoMovieVector3 = corner(9 * triangle);
          return {
            distance: start + distance,
            normal: normalize(
              cross(
                subtract(corner(9 * triangle + 3), one),
                subtract(corner(9 * triangle + 6), one),
              ),
            ),
          };
        },
      );
    },
    bend: () => new Float64Array(9),
    sheet: prepareTriangleSheet(corners, hierarchy),
  };
}
