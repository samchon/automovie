import type { SurfaceDriftRow } from "./SurfaceDriftRow";

/** Add rates, each times its factor. */
export function mixDriftRows(
  ...terms: readonly (readonly [factor: number, row: SurfaceDriftRow])[]
): SurfaceDriftRow {
  const sum: [number, number, number, number, number] = [0, 0, 0, 0, 0];
  for (const [factor, row] of terms)
    for (const k of [0, 1, 2, 3, 4] as const) sum[k] += factor * row[k];
  return sum;
}
