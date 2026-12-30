import type { IAutoMovieConstructionDiagnostic } from "@automovie/interface";

import { settleHumanOpeningRows } from "./settleHumanOpeningRows";

/**
 * Settle each opening on a private copy of the supplied chart rows.
 *
 * @param mesh Closed skin with its original owner, station and phase per vertex.
 * @param openings Owners of each opening, in diagnostic order.
 * @param notes Receives missing openings and vertices without a distinct address.
 * @returns The rows after each opening has been reduced to one rim.
 */
export function settleHumanOpenings(
  mesh: Omit<Parameters<typeof settleHumanOpeningRows>[0], "drawing">,
  openings: readonly (readonly string[])[],
  notes: IAutoMovieConstructionDiagnostic[] = [],
): Float64Array {
  const { positions, indices, owners, coordinates } = mesh;
  return settleHumanOpeningRows(
    { positions, indices, owners, coordinates: coordinates.slice() },
    openings,
    notes,
  ).coordinates;
}
