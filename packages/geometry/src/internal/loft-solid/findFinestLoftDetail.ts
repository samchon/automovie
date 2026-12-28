import type { ILoftComposition } from "./ILoftComposition";
import { readLoftComposition } from "./readLoftComposition";

/**
 * Finest detail of the parts whose skin passes through a cell with this middle, or the given one if
 * none is finer. A fine part may enter a coarse cell between its edges and shape neither its middle
 * nor a crossing on its rim.
 *
 * @param reach Half of the cell's diagonal.
 */
export function findFinestLoftDetail(
  node: ILoftComposition,
  cx: number,
  cy: number,
  cz: number,
  side: number,
  reach: number,
  finest: number,
  unit: number,
  turning: number,
): number {
  // No descendant is finer than the grid unit. Below this side even
  // a crossing by the finest skin cannot require another division.
  if (finest <= unit || side <= turning * unit) return finest;
  if (node.type !== "part") {
    let least: number = finest;
    for (let i: number = 0; least > unit && i < node.children.length; ++i)
      least = findFinestLoftDetail(node.children[i]!, cx, cy, cz, side, reach, least, unit, turning);
    return least;
  }
  if (node.root === null) return finest;
  const { detail } = node.solid;
  if (detail >= finest || side <= turning * detail) return finest;
  // For a single part, no triangle within reach * (1 + 1e-12) + rise guarantees |distance| > reach
  // even deep inside, skipping the unbounded root-0 retry.
  const reading: ILoftComposition.IReading | null = readLoftComposition(
    node,
    cx,
    cy,
    cz,
    reach * (1 + 1e-12),
    undefined,
    true,
  );
  return reading !== null && Math.abs(reading.distance) <= reach ? detail : finest;
}
