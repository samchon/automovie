import { orientSolidChart } from "../solid-chart-mesh/orientSolidChart";

/**
 * Whether the ray from a point toward higher `x` crosses a directed edge.
 *
 * The edge's lower end counts and its upper end does not, so a ring's
 * crossings change parity once at a shared corner. The side is decided exactly
 * (`orientSolidChart`), and a point on the edge is not crossed.
 */
export function edgeCrossesRay(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  x: number,
  y: number,
): boolean {
  const upward: boolean = toY > y;
  if (fromY > y === upward) return false;
  // Edges lying strictly left or right of `x` settle the +x ray test without tuple allocations or exact orient2d.
  if (fromX < x && toX < x) return false;
  if (fromX > x && toX > x) return true;
  const side: number = orientSolidChart([fromX, fromY], [toX, toY], [x, y]);
  return upward ? side > 0 : side < 0;
}
