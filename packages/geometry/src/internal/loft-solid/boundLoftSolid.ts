import type { ILoftSolid } from "./ILoftSolid";

/** Square distance from a point to the box of a hierarchy node. */
export function boundLoftSolid(
  { bounds }: Pick<ILoftSolid, "bounds">, node: number, x: number, y: number, z: number,
): number {
  const k: number = 6 * node;
  const dx: number = Math.max(bounds[k]! - x, 0, x - bounds[k + 3]!);
  const dy: number = Math.max(bounds[k + 1]! - y, 0, y - bounds[k + 4]!);
  const dz: number = Math.max(bounds[k + 2]! - z, 0, z - bounds[k + 5]!);
  return dx * dx + dy * dy + dz * dz;
}
