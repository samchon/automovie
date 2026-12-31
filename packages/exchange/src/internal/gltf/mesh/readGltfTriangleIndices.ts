import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import { takePart } from "../../fault/takePart";
import type { IGltfStructure } from "../IGltfStructure";
import { readAccessorUint32 } from "../accessor/readAccessorUint32";

/**
 * Decode glTF triangle list (4), strip (5) or fan (6) indices into a triangle list.
 *
 * Returns `null` for an unindexed triangle list and `undefined` when the index
 * accessor itself could not be read.
 */
export function readGltfTriangleIndices(
  structure: IGltfStructure,
  accessor: unknown,
  vertexCount: number,
  mode: number,
  findings: IAutoMovieGltfInspection.IFinding[],
): Uint32Array | null | undefined {
  if (mode === 4) {
    if (typeof accessor !== "number") return null;
    const raw: Uint32Array | null = takePart(
      findings,
      (): Uint32Array => readAccessorUint32(structure.source, accessor),
      null,
      "The primitive was left out.",
    );
    return raw === null ? undefined : raw;
  }
  let source: Uint32Array | null = null;
  if (typeof accessor === "number") {
    const raw: Uint32Array | null = takePart(
      findings,
      (): Uint32Array => readAccessorUint32(structure.source, accessor),
      null,
      "The primitive was left out.",
    );
    if (raw === null) return undefined;
    source = raw;
  }
  const length: number = source !== null ? source.length : vertexCount;
  if (length < 3 || (mode !== 5 && mode !== 6)) return new Uint32Array(0);
  const triangles: Uint32Array = new Uint32Array((length - 2) * 3);
  let out: number = 0;
  if (mode === 5) {
    for (let i: number = 0; i + 2 < length; ++i) {
      const a: number = source !== null ? source[i]! : i;
      const b: number = source !== null ? source[i + 1]! : i + 1;
      const c: number = source !== null ? source[i + 2]! : i + 2;
      if (i % 2 === 0) {
        triangles[out++] = a;
        triangles[out++] = b;
        triangles[out++] = c;
      } else {
        triangles[out++] = b;
        triangles[out++] = a;
        triangles[out++] = c;
      }
    }
  } else {
    const first: number = source !== null ? source[0]! : 0;
    for (let i: number = 1; i + 1 < length; ++i) {
      triangles[out++] = first;
      triangles[out++] = source !== null ? source[i]! : i;
      triangles[out++] = source !== null ? source[i + 1]! : i + 1;
    }
  }
  return triangles;
}
