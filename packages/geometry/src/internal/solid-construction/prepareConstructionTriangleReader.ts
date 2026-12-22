import { AutoMovieGeometryResultOperations } from "../../operations/AutoMovieGeometryResultOperations";
import type {
  IAutoMovieGeometryError,
  IAutoMovieConstructionRealization as Realization,
} from "@automovie/interface";

import type { IConstructionVertexTrace } from "./IConstructionVertexTrace";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;

/** A directed triangle lookup needs three reads and no reverse incidence table. */
export function prepareConstructionTriangleReader(
  mesh: Realization.IMesh,
  read: NonNullable<IConstructionVertexTrace["read"]>,
): Realization.ITriangleReader {
  return (ordinal: number): ReturnType<Realization.ITriangleReader> => {
    if (
      !Number.isSafeInteger(ordinal) ||
      ordinal < 0 ||
      ordinal >= Math.floor(mesh.indices.length / 3)
    )
      return refuseGeometry("mesh", "No such emitted triangle", { path: "$input.ordinal", value: ordinal });
    const start: number = ordinal * 3;
    const errors: IAutoMovieGeometryError[] = [];
    function corner(offset: number): Realization.IVertex | null {
      const raw: number = mesh.indices[start + offset]!;
      const value: Realization.IVertex | null = read(raw);
      if (value === null)
        errors.push(...refuseGeometry("mesh", "Missing or ambiguous emitted owner", {
          path: `$input.mesh.indices[${start + offset}]`, value: raw,
        }).errors);
      return value;
    }
    const a: Realization.IVertex | null = corner(0);
    const b: Realization.IVertex | null = corner(1);
    const c: Realization.IVertex | null = corner(2);
    return a && b && c
      ? { success: true, value: [a, b, c] }
      : { success: false, value: null, errors };
  };
}
