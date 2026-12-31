import { resolvePchipFieldSlopes } from "../../curve-interpolation/resolvePchipFieldSlopes";

/** Resolve the PCHIP slopes of every node component along the stations. */
export function fieldSlopes(
  xs: readonly number[],
  rows: readonly (readonly (readonly number[])[])[],
): [number, number, number][][] {
  return resolvePchipFieldSlopes(xs, rows);
}
