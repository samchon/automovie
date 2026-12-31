import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import { takePart } from "../../fault/takePart";
import type { IGltfStructure } from "../IGltfStructure";
import { readAccessor } from "../accessor/readAccessor";
import { matchesGltfVertexCount } from "./matchesGltfVertexCount";

/**
 * Decode glTF `COLOR_0` vertex colors into clamped RGB floats and report any
 * non-opaque RGBA alpha channel that RGB vertex colors cannot preserve.
 */
export function readGltfVertexColors(
  structure: IGltfStructure,
  accessor: unknown,
  vertexCount: number,
  meshIndex: number,
  primitiveIndex: number,
  findings: IAutoMovieGltfInspection.IFinding[],
): Float32Array | undefined {
  if (typeof accessor !== "number") return undefined;
  if (
    !matchesGltfVertexCount(
      structure,
      accessor,
      vertexCount,
      `meshes[${meshIndex}].primitives[${primitiveIndex}].attributes.COLOR_0`,
      "Vertex colours were left out.",
      findings,
    )
  )
    return undefined;
  const raw: Float64Array | null = takePart(
    findings,
    (): Float64Array => readAccessor(structure.source, accessor),
    null,
    "Vertex colours were left out.",
  );
  if (raw === null) return undefined;
  const stride: number = raw.length / vertexCount;
  if (stride !== 3 && stride !== 4) {
    findings.push({
      path: `meshes[${meshIndex}].primitives[${primitiveIndex}].attributes.COLOR_0`,
      reason: `accessors[${accessor}] holds ${raw.length} numbers for ${vertexCount} vertices, which is neither RGB nor RGBA of each. Vertex colours were left out.`,
    });
    return undefined;
  }
  const rgb: Float32Array = new Float32Array(vertexCount * 3);
  let minAlpha: number = 1;
  for (let i: number = 0; i < vertexCount; ++i) {
    rgb[i * 3] = Math.min(1, Math.max(0, raw[i * stride]!));
    rgb[i * 3 + 1] = Math.min(1, Math.max(0, raw[i * stride + 1]!));
    rgb[i * 3 + 2] = Math.min(1, Math.max(0, raw[i * stride + 2]!));
    if (stride === 4) {
      const alpha: number = Math.min(1, Math.max(0, raw[i * 4 + 3]!));
      if (alpha < minAlpha) minAlpha = alpha;
    }
  }
  if (stride === 4 && minAlpha < 1) {
    findings.push({
      path: `meshes[${meshIndex}].primitives[${primitiveIndex}].attributes.COLOR_0`,
      reason: `COLOR_0 accessor accessors[${accessor}] supplies VEC4 RGBA vertex alpha (min alpha ${minAlpha}), which RGB vertex colors do not preserve.`,
    });
  }
  return rgb;
}
