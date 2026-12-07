import type { AutoMovieEngineXpbdSupportRows } from "../../physics/AutoMovieEngineXpbdSupportRows";

export function compareWarmPlace(a: AutoMovieEngineXpbdSupportRows.WarmPlace, b: AutoMovieEngineXpbdSupportRows.WarmPlace): number {
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2] || a[3] - b[3];
}
