import type { PhysicalShapeQueryWidening } from "./PhysicalShapeQueryWidening";

/** Read the interpolated radius at a parameter of the tapered segment. */
export function preparePhysicalShapeQueryWidening(
  taper: readonly [number, number],
): PhysicalShapeQueryWidening {
  const [from, to] = taper;
  const change: number = to - from;
  return (u) => from + change * u;
}
