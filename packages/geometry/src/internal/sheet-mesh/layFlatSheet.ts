import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import type { ILaidSheetSurface } from "./ILaidSheetSurface";
import type { ISheetForm } from "./ISheetForm";
import type { ISheetLevels } from "./ISheetLevels";
import { sheetMesh } from "./sheetMesh";

/**
 * Triangulate one flat sheet form and embed its points in 3D space using its middle-plane
 * basis `(origin, along, across)`.
 *
 * @param form Sheet form in 3D space.
 * @param cell Target thread spacing in metres. The diagonals can be longer.
 * @param levels Lines across the whole outline that become a row or a column of the mesh.
 */
export function layFlatSheet(
  form: ISheetForm,
  cell: number,
  levels?: ISheetLevels,
): ILaidSheetSurface {
  const { points, triangles } = sheetMesh(form, cell, levels);
  return {
    points: points.map(({ x, z }: IAutoMovieVector3): IAutoMovieVector3 =>
      AutoMovieGeometryVector3.addScaled(
        AutoMovieGeometryVector3.addScaled(form.origin, form.along, x),
        form.across,
        z,
      ),
    ),
    pieces: [{ form, triangles }],
  };
}
