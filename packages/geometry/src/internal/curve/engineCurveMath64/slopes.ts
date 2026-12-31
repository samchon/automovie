import { resolvePchipStationSlopes } from "../../curve-interpolation/resolvePchipStationSlopes";

/** Resolve the scalar PCHIP slope at every station. */
export function slopes(
  xs: readonly number[],
  values: readonly number[],
): number[] {
  return resolvePchipStationSlopes(xs, values);
}
