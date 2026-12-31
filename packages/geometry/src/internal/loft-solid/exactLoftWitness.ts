import { exactTriangleWitness } from "../triangle-geometry/exactTriangleWitness";
import type { ILoftExactWitness } from "./ILoftExactWitness";
import type { ILoftSolid } from "./ILoftSolid";

/** Resolve a loft face using its three original position indices. */
export function exactLoftWitness(
  { triangles, positions }: Pick<ILoftSolid, "positions" | "triangles">,
  index: number,
  x: number,
  y: number,
  z: number,
): ILoftExactWitness {
  const a: number = 3 * triangles[3 * index]!;
  const b: number = 3 * triangles[3 * index + 1]!;
  const c: number = 3 * triangles[3 * index + 2]!;
  return exactTriangleWitness(positions, a, b, c, x, y, z);
}
