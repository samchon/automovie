import { readPchipSecants } from "./readPchipSecants";
import { readPchipWidths } from "./readPchipWidths";
import { resolvePchipPowers } from "./resolvePchipPowers";
import { resolvePchipSlopes } from "./resolvePchipSlopes";

/**
 * Resolve each interval's powers from finite values and derivatives per
 * coordinate unit; absent derivatives take Fritsch–Butland seeds.
 */
export function preparePchipSplinePowers(
  xs: readonly number[],
  values: readonly number[],
  derivatives?: readonly number[],
): [number, number, number, number][] {
  const widths: number[] = readPchipWidths(xs);
  if (values.length !== xs.length)
    throw new Error("Matching spline values required");
  const secants: number[] = readPchipSecants(widths, values);
  const resolved: readonly number[] =
    derivatives ?? resolvePchipSlopes(widths, secants);
  if (resolved.length !== xs.length)
    throw new Error("Matching spline derivatives required");
  return widths.map(
    (width: number, i: number): [number, number, number, number] =>
      resolvePchipPowers(
        width,
        secants[i]!,
        values[i]!,
        resolved[i]!,
        resolved[i + 1]!,
      ),
  );
}
