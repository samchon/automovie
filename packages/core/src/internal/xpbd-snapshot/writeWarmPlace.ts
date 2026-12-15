import type { AutoMovieCoreXpbdSupportRows } from "../../physics/contact/AutoMovieCoreXpbdSupportRows";

/** Encode a warm row with the snapshot's existing key grammar. */
export function writeWarmPlace(
  [kind, owner, group, row]: AutoMovieCoreXpbdSupportRows.WarmPlace,
): string {
  if (kind === 0) return `n${owner}.${group}:${row}`;
  if (kind === 1)
    return `p${owner}.${group}:${row < 2 ? -1 : 1}${row % 2 === 0 ? -1 : 1}`;
  if (kind === 2) return `t${owner}.${group}:${row === 0 ? -1 : 1}`;
  if (kind === 3) return `c${owner}:${group}${row === 0 ? "-" : "+"}`;
  return `b${owner}`;
}
