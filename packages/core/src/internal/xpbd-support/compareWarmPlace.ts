import type { AutoMovieCoreXpbdSupportRows } from "../../physics/contact/AutoMovieCoreXpbdSupportRows";

export function compareWarmPlace(
  a: AutoMovieCoreXpbdSupportRows.WarmPlace,
  b: AutoMovieCoreXpbdSupportRows.WarmPlace,
): number {
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2] || a[3] - b[3];
}
