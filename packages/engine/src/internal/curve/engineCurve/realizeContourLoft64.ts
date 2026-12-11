import type {
  IAutoMovieContourLoft64,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseGeometry } from "../../geometry-result/refuseGeometry";
import { admitContourDocument64 } from "./admitContourDocument64";
import { tessellateContourLoft64 } from "./tessellateContourLoft64";

/** Keep the realized contour mesh and curves when local tiling cannot complete. */
export function realizeContourLoft64(
  input: IAutoMovieContourLoft64,
): IAutoMovieResult<
  IAutoMovieContourLoft64.IResult,
  IAutoMovieGeometryError,
  IAutoMovieContourLoft64.IResult | null
> {
  const document = admitContourDocument64(input);
  if (!document.success) return document;
  const value: IAutoMovieContourLoft64.IResult = tessellateContourLoft64(input, document.value);
  if (value.unresolved.length === 0) return { success: true, value };
  const errors: IAutoMovieGeometryError[] = value.unresolved.flatMap((relationship) =>
    refuseGeometry("surface", relationship.reason ?? "Contour group has no supported tiling.", {
      path: "$input.intervals",
      value: relationship,
    }).errors,
  );
  const retained: boolean = value.mesh.indices!.length !== 0 ||
    value.construction.some((line) => line.points.length > 1);
  return { success: false, value: retained ? value : null, errors };
}
