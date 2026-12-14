import { readPchipSecants } from "./readPchipSecants";
import { readPchipWidths } from "./readPchipWidths";
import { resolvePchipSlopes } from "./resolvePchipSlopes";

/**
 * Resolve dy/dx at finite, strictly increasing matching stations by
 * Fritsch–Butland slopes.
 */
export function resolvePchipStationSlopes(
  xs: readonly number[],
  values: readonly number[],
): number[] {
  const widths: number[] = readPchipWidths(xs);
  if (values.length !== xs.length)
    throw new Error("Matching spline values required");
  return resolvePchipSlopes(widths, readPchipSecants(widths, values));
}
