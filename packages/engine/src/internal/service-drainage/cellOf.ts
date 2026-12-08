import type {
  IAutoMovieFluidDomain,
  IAutoMovieServiceNode,
} from "@automovie/interface";

import type { ICellOfResult } from "./ICellOfResult";

/**
 * Resolve the lattice cell a node stands over, refusing one that stands off it.
 */
export function cellOf(
  domain: IAutoMovieFluidDomain,
  node: IAutoMovieServiceNode,
  zone: string,
): ICellOfResult {
  const column: number = Math.floor(
    (node.position.x - domain.grid.origin.x) / domain.grid.cellX,
  );
  const row: number = Math.floor(
    (node.position.z - domain.grid.origin.z) / domain.grid.cellZ,
  );
  if (
    column < 0 ||
    row < 0 ||
    column >= domain.grid.columns ||
    row >= domain.grid.rows
  )
    throw new Error(
      `wet zone "${zone}" node "${node.id}" stands off the lattice of fluid domain "${domain.id}"`,
    );
  return { column, row };
}
