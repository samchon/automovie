import type {
  IAutoMovieGeometryError,
  IAutoMovieRigSolid,
} from "@automovie/interface";

import { readPhysicalShapeHull } from "../convex-hull/physical-hull/readPhysicalShapeHull";
import { missGeometry } from "../geometry-result/missGeometry";
import { listMeshCorners } from "../surface-gap/listMeshCorners";

/**
 * Read what a line can meet of a solid of a link, and tell everything that is wrong with it.
 *
 * @returns `null` when it has no face.
 */
export function readLineFaces(
  solid: Exclude<IAutoMovieRigSolid, { readonly kind: "terrain" }>,
  tell: (finding: IAutoMovieGeometryError) => void,
): LineFaces | null {
  if (solid.kind === "mesh") {
    const { corners } = listMeshCorners(solid, tell);
    if (corners.length > 0) return { type: "triangles", corners };
  } else if (
    solid.kind !== "hull" ||
    readPhysicalShapeHull(solid).faces.length > 0
  )
    return { type: "convex", solid };
  tell(
    missGeometry(
      "surface",
      `Solid ${solid.id} has no face, so no line meets it.`,
      {
        path: "$input",
        value: solid.id,
        expected: "One triangle with an area, or a hull with a volume",
        fix: "Give the points that span the solid.",
      },
    ),
  );
  return null;
}

/** Nine numbers for each triangle, or a solid that is convex. */
type LineFaces =
  | { readonly type: "triangles"; readonly corners: Float64Array }
  | { readonly type: "convex"; readonly solid: Exclude<IAutoMovieRigSolid, { readonly kind: "terrain" | "mesh" }> };
