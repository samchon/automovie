import type { ISurfaceBend } from "./ISurfaceBend";
import type { SurfaceDriftRow } from "./SurfaceDriftRow";
import { mixDriftRows } from "./mixDriftRows";

/** Read how fast a supporting place moves while the normal turns at the given rate. */
export function bendDriftRows(
  { uu, uv, vv }: ISurfaceBend,
  [u, v]: readonly [SurfaceDriftRow, SurfaceDriftRow],
): [SurfaceDriftRow, SurfaceDriftRow] {
  return [mixDriftRows([uu, u], [uv, v]), mixDriftRows([uv, u], [vv, v])];
}
