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
  let source: Uint32Array;
  if (typeof accessor === "number") {
    const raw: Uint32Array | null = takePart(
      findings,
      (): Uint32Array => readAccessorUint32(structure.source, accessor),
      null,
      "The primitive was left out.",
    );
    if (raw === null) return undefined;
    source = raw;
  } else {
    source = Uint32Array.from({ length: vertexCount }, (_: unknown, i: number): number => i);
  }
  if (source.length < 3) return new Uint32Array(0);
  const triangles: number[] = [];
  if (mode === 5) {
    for (let i: number = 0; i + 2 < source.length; ++i) {
      if (i % 2 === 0)
        triangles.push(source[i]!, source[i + 1]!, source[i + 2]!);
      else triangles.push(source[i + 1]!, source[i]!, source[i + 2]!);
    }
  } else if (mode === 6) {
    for (let i: number = 1; i + 1 < source.length; ++i)
      triangles.push(source[0]!, source[i]!, source[i + 1]!);
  }
  return Uint32Array.from(triangles);
}
