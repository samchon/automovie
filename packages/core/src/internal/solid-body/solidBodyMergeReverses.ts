import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieCoreSolidVector } from "../../geometry/solid/AutoMovieCoreSolidVector";
import { solidDomainJet1 } from "../solid-trace/solidDomainJet1";

/** Compare neighboring analytic normals on the mesh grid and its midpoints. */
export function solidBodyMergeReverses(
  surface: IAutoMovieSolidSurface,
  length: number,
  rows: number,
  columns: number,
): IAutoMovieResult<boolean, IAutoMovieGeometryError, null> {
  const { cross, dot, unit } = AutoMovieCoreSolidVector;
  const layers: number = 2 * rows;
  const phases: number = 2 * columns;
  let previous: AutoMovieVector3Tuple[] = [];
  // The candidate restores the part-side direction, so check that end first.
  for (let row: number = layers; row >= 0; --row) {
    const current: AutoMovieVector3Tuple[] = [];
    for (let column: number = 0; column < phases; ++column) {
      const jet: ReturnType<typeof solidDomainJet1> = solidDomainJet1(
        surface,
        (length * row) / layers,
        (2 * Math.PI * column) / phases,
      );
      if (!jet.success) return jet;
      if (jet.value === null) return { success: true, value: true };
      const normal: AutoMovieVector3Tuple | null = unit(
        cross(jet.value.u, jet.value.v),
      );
      if (
        normal === null ||
        (column > 0 && dot(normal, current[column - 1]!) <= 0) ||
        (row < layers && dot(normal, previous[column]!) <= 0)
      )
        return { success: true, value: true };
      current.push(normal);
    }
    if (dot(current[0]!, current[phases - 1]!) <= 0)
      return { success: true, value: true };
    previous = current;
  }
  return { success: true, value: false };
}
