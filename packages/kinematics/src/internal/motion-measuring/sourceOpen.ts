import type { AutoMovieStagingUnit } from "@automovie/interface";

import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureSource } from "./IMeasureSource";

/** A measure of which something is missing at every second. */
export function sourceOpen(
  unit: AutoMovieStagingUnit,
  missing: string,
): IMeasureSource {
  const open: IMeasureOpen = { type: "open", missing, halve: false };
  return { unit, cuts: [], enclose: () => open, read: () => open };
}
