import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import type { ISheetForm } from "./ISheetForm";

/** Orthogonally project a 3D point onto a sheet's `(along, across)` plane (`y = 0`). */
export function flatOf(
  { along, across }: Pick<ISheetForm, "along" | "across">,
  point: IAutoMovieVector3,
): IAutoMovieVector3 {
  return {
    x: AutoMovieGeometryVector3.dot(along, point),
    y: 0,
    z: AutoMovieGeometryVector3.dot(across, point),
  };
}
