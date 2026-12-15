import type { IAutoMovieHumanNail } from "@automovie/interface";

import type { IHumanNailSkinGrid } from "./IHumanNailSkinGrid";

/**
 * Verify that an optional `IHumanNailSkinGrid` descriptor has valid integer
 * dimensions, positive finite station spacing, exact buffer length, and
 * matching `[skin.first, skin.tip]` bounds before enabling grid-backed reads.
 */
export function isUsableHumanNailSkinGrid(
  grid: IHumanNailSkinGrid | undefined,
  skin: IAutoMovieHumanNail.ISkin,
): grid is IHumanNailSkinGrid {
  if (grid === undefined) return false;
  if (
    !Number.isInteger(grid.rows) ||
    grid.rows < 2 ||
    !Number.isInteger(grid.phaseSamples) ||
    grid.phaseSamples < 2
  )
    return false;
  if (
    !(grid.pitch > 0) ||
    grid.pitch === Infinity ||
    !(Math.abs(grid.first) < Infinity)
  )
    return false;
  if (grid.net.length !== grid.rows * grid.phaseSamples * 3) return false;
  if (!(Math.abs(grid.first - skin.first) <= 1e-12)) return false;
  const gridEnd: number = grid.first + grid.pitch * (grid.rows - 1);
  return Math.abs(gridEnd - skin.tip) <= 1e-9;
}
