import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import type { ISolidSurfaceJet1 } from "../solid-join/ISolidSurfaceJet1";
import { solidDomainJet1 } from "../solid-trace/solidDomainJet1";
import type { ISolidBodyReversal } from "./ISolidBodyReversal";

/**
 * Compare neighboring analytic normals on the mesh grid and its midpoints, and
 * hand out the grid read on the way.
 */
export function solidBodyMergeReverses(
  surface: IAutoMovieSolidSurface,
  length: number,
  rows: number,
  columns: number,
): IAutoMovieResult<ISolidBodyReversal, IAutoMovieGeometryError, null> {
  const { cross, dot, unit } = AutoMovieGeometrySolidVector;
  const layers: number = 2 * rows;
  const phases: number = 2 * columns;
  // solidDomainJet1 returns owned vectors. Only draw samples survive this
  // check, and only a complete, warning-free candidate can supply the grid.
  const stations: number[] = [];
  const angles: number[] = [];
  let jets: ISolidSurfaceJet1[] | null = [];
  const folded: IAutoMovieResult<ISolidBodyReversal, IAutoMovieGeometryError, null> = {
    success: true,
    value: { reversed: true, readings: null },
  };
  let previous: AutoMovieVector3Tuple[] = [];
  // The candidate restores the part-side direction, so check that end first.
  for (let row: number = layers; row >= 0; --row) {
    const current: AutoMovieVector3Tuple[] = [];
    const u: number = (length * row) / layers;
    const drawRow: boolean = jets !== null && row % 2 === 0;
    if (drawRow) stations[row / 2] = u;
    for (let column: number = 0; column < phases; ++column) {
      const v: number = (2 * Math.PI * column) / phases;
      const jet: ReturnType<typeof solidDomainJet1> = solidDomainJet1(
        surface,
        u,
        v,
      );
      if (!jet.success) return jet;
      if (jet.value === null) return folded;
      if (drawRow && column % 2 === 0 && jets !== null) {
        if (jet.warnings?.length) jets = null;
        else {
          if (row === layers) angles[column / 2] = v;
          jets[(row / 2) * columns + column / 2] = jet.value;
        }
      }
      const normal: AutoMovieVector3Tuple | null = unit(
        cross(jet.value.u, jet.value.v),
      );
      if (
        normal === null ||
        (column > 0 && dot(normal, current[column - 1]!) <= 0) ||
        (row < layers && dot(normal, previous[column]!) <= 0)
      )
        return folded;
      current.push(normal);
    }
    if (dot(current[0]!, current[phases - 1]!) <= 0) return folded;
    previous = current;
  }
  return {
    success: true,
    value: {
      reversed: false,
      readings: jets === null ? null : { stations, phases: angles, jets },
    },
  };
}
