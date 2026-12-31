import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import type { IGltfStructure } from "../IGltfStructure";

/**
 * Whether an accessor states one element for each vertex of its primitive.
 *
 * Ask before reading it: an accessor without a buffer view is allocated by the
 * count it states, which no byte of the file bounds. One that is no record is
 * left to its reader.
 *
 * @param consequence What the caller does without the accessor.
 * @reference Khronos glTF 2.0 specification, section 3.7.2.1: all attribute
 *   accessors of a primitive have the same count.
 */
export function matchesGltfVertexCount(
  structure: IGltfStructure,
  accessorIndex: number,
  vertexCount: number,
  path: string,
  consequence: string,
  findings: IAutoMovieGltfInspection.IFinding[],
): boolean {
  const raw: unknown = structure.source.accessors[accessorIndex];
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return true;
  const count: unknown = (raw as Record<string, unknown>).count;
  if (typeof count === "number" && count !== vertexCount) {
    findings.push({
      path,
      reason: `Accessor count ${count} does not match the primitive's ${vertexCount} vertices. ${consequence}`,
    });
    return false;
  }
  return true;
}
