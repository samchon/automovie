import type {
  IAutoMovieConstructionRealization,
  IAutoMovieGeometryError,
} from "@automovie/interface";

import type { IAutoMovieGeometryRealization } from "../../geometry/construction/IAutoMovieGeometryRealization";
import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";
import type { IConstructionVertexTrace } from "./IConstructionVertexTrace";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;

/** A directed triangle lookup needs three reads and no reverse incidence table. */
export function prepareConstructionTriangleReader(
  mesh: IAutoMovieConstructionRealization.IMesh,
  read: NonNullable<IConstructionVertexTrace["read"]>,
): IAutoMovieGeometryRealization.ITriangleReader {
  return (
    ordinal: number,
  ): ReturnType<IAutoMovieGeometryRealization.ITriangleReader> => {
    if (
      !Number.isSafeInteger(ordinal) ||
      ordinal < 0 ||
      ordinal >= Math.floor(mesh.indices.length / 3)
    )
      return refuseGeometry("mesh", "No such emitted triangle", { path: "$input.ordinal", value: ordinal });
    const start: number = ordinal * 3;
    const errors: IAutoMovieGeometryError[] = [];
    function corner(
      offset: number,
    ): IAutoMovieGeometryRealization.IVertex | null {
      const raw: number = mesh.indices[start + offset]!;
      const value: IAutoMovieGeometryRealization.IVertex | null = read(raw);
      if (value === null)
        errors.push(...refuseGeometry("mesh", "Missing or ambiguous emitted owner", {
          path: `$input.mesh.indices[${start + offset}]`, value: raw,
        }).errors);
      return value;
    }
    const a: IAutoMovieGeometryRealization.IVertex | null = corner(0);
    const b: IAutoMovieGeometryRealization.IVertex | null = corner(1);
    const c: IAutoMovieGeometryRealization.IVertex | null = corner(2);
    return a && b && c
      ? { success: true, value: [a, b, c] }
      : { success: false, value: null, errors };
  };
}
