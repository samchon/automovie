/**
 * Minimum local cell share relative to participating part detail (`COARSE.parting`).
 * Caps conservative local blend refinement to at most two octaves below the local part
 * detail so narrow transitions never trigger unbounded subdivision.
 */
const MIN_BLEND_CELL_SHARE: number = 1 / 4;

/**
 * Resolve the effective local cell size for a blend or difference operation.
 *
 * Leaves operations without an explicit `detail` (or with `detail >= cell`)
 * unchanged at `cell`, and clamps narrower requests conservatively to
 * `[MIN_BLEND_CELL_SHARE * cell, cell]` so the function stays continuous and
 * monotonically non-decreasing in `cell`.
 */
export function resolveLoftBlendDetail(
  detail: number | undefined,
  cell: number,
): number {
  if (detail === undefined || !(detail < cell)) return cell;
  return Math.max(detail, MIN_BLEND_CELL_SHARE * cell);
}
