import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISheetForm } from "./ISheetForm";

/** Where a point lies in the plane of a sheet when it is brought there squarely. */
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
