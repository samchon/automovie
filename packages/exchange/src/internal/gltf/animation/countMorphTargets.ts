import { object } from "../properties/object";
import { optionalArray } from "../properties/optionalArray";

/**
 * Morph targets of a node's mesh, which all its primitives have equally many of.
 *
 * @returns `null` without a mesh, a primitive that shows something or a target.
 */
export function countMorphTargets(
  node: Record<string, unknown>,
  meshes: readonly unknown[],
): number | null {
  if (node.mesh === undefined) return null;
  const path: string = `meshes[${node.mesh as number}].primitives`;
  const primitives: unknown[] = optionalArray(
    object(meshes[node.mesh as number], path).primitives,
    path,
  );
  const place: number = primitives.findIndex(
    (primitive: unknown): boolean => primitive !== null,
  );
  if (place === -1) return null;
  const { length }: unknown[] = optionalArray(
    object(primitives[place], `${path}[${place}]`).targets,
    `${path}[${place}].targets`,
  );
  return length === 0 ? null : length;
}
