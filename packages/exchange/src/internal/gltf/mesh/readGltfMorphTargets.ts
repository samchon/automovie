import type { IAutoMovieMeshMorphTarget } from "@automovie/interface";

import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import { takePart } from "../../fault/takePart";
import type { IGltfStructure } from "../IGltfStructure";
import { readAccessorFloat32 } from "../accessor/readAccessorFloat32";
import { readGltfSparseVec3 } from "./readGltfSparseVec3";

/**
 * Decode glTF primitive morph targets, preserving slot indices and pure sparse
 * storage, and reporting unsupported attribute semantics in `findings`.
 */
export function readGltfMorphTargets(
  structure: IGltfStructure,
  rawTargets: unknown,
  targetNames: readonly string[],
  vertexCount: number,
  meshIndex: number,
  primitiveIndex: number,
  findings: IAutoMovieGltfInspection.IFinding[],
): IAutoMovieMeshMorphTarget[] | undefined {
  if (!Array.isArray(rawTargets) || rawTargets.length === 0) return undefined;
  const targets: IAutoMovieMeshMorphTarget[] = [];
  for (let i: number = 0; i < rawTargets.length; ++i) {
    const entry: unknown = rawTargets[i];
    const name: string = targetNames[i] ?? `target_${i}`;
    const targetPath: string = `meshes[${meshIndex}].primitives[${primitiveIndex}].targets[${i}]`;
    if (typeof entry !== "object" || entry === null) {
      findings.push({
        path: targetPath,
        reason: `Morph target ${i} is not an attribute map; kept as a zero slot to preserve weight indices.`,
      });
      targets.push(zeroMorphTarget(name));
      continue;
    }
    const attrs: Record<string, unknown> = entry as Record<string, unknown>;
    const unsupported: string[] = Object.keys(attrs).filter(
      (key: string): boolean => key !== "POSITION" && key !== "NORMAL",
    );
    if (unsupported.length > 0) {
      findings.push({
        path: targetPath,
        reason: `Morph target ${i} declares unsupported attribute semantics (${unsupported.join(", ")}) which were left out.`,
      });
    }
    if (typeof attrs.POSITION !== "number") {
      if (typeof attrs.NORMAL === "number") {
        const normAccessor: number = attrs.NORMAL;
        if (
          !matchesMorphVertexCount(
            structure,
            normAccessor,
            vertexCount,
            `${targetPath}.NORMAL`,
            `Normals of morph target ${i} were left out.`,
            findings,
          )
        ) {
          targets.push(zeroMorphTarget(name));
          continue;
        }
        const normSparse = takePart(
          findings,
          () => readGltfSparseVec3(structure, normAccessor),
          undefined,
          `Normals of morph target ${i} were left out.`,
        );
        if (normSparse === undefined) {
          targets.push(zeroMorphTarget(name));
          continue;
        }
        if (normSparse !== null) {
          targets.push({
            name,
            indices: normSparse.indices,
            positions: new Float32Array(normSparse.values.length),
            normals: normSparse.values,
          });
          continue;
        }
        const normals: Float32Array | null = readMorphDenseVec3(
          structure,
          normAccessor,
          vertexCount,
          findings,
          `Normals of morph target ${i} were left out.`,
        );
        if (normals === null) {
          targets.push(zeroMorphTarget(name));
          continue;
        }
        targets.push({
          name,
          positions: new Float32Array(normals.length),
          normals,
        });
        continue;
      }
      if (unsupported.length === 0) {
        findings.push({
          path: targetPath,
          reason: `Morph target ${i} defines neither POSITION nor NORMAL deltas; kept as a zero slot to preserve weight indices.`,
        });
      }
      targets.push(zeroMorphTarget(name));
      continue;
    }
    const posAccessor: number = attrs.POSITION;
    if (
      !matchesMorphVertexCount(
        structure,
        posAccessor,
        vertexCount,
        `${targetPath}.POSITION`,
        `Morph target ${i} was left out.`,
        findings,
      )
    ) {
      targets.push(zeroMorphTarget(name));
      continue;
    }

    // Preserve pure sparse glTF morph accessors without expanding to dense arrays.
    const posSparse = takePart(
      findings,
      () => readGltfSparseVec3(structure, posAccessor),
      undefined,
      `Morph target ${i} was left out.`,
    );
    if (posSparse === undefined) {
      targets.push(zeroMorphTarget(name));
      continue;
    }
    if (posSparse !== null) {
      if (typeof attrs.NORMAL !== "number") {
        targets.push({
          name,
          indices: posSparse.indices,
          positions: posSparse.values,
          normals: null,
        });
        continue;
      }
      const normAccessor: number = attrs.NORMAL;
      if (
        !matchesMorphVertexCount(
          structure,
          normAccessor,
          vertexCount,
          `${targetPath}.NORMAL`,
          `Normals of morph target ${i} were left out.`,
          findings,
        )
      ) {
        targets.push({
          name,
          indices: posSparse.indices,
          positions: posSparse.values,
          normals: null,
        });
        continue;
      }
      const normSparse = takePart(
        findings,
        () => readGltfSparseVec3(structure, normAccessor),
        undefined,
        `Normals of morph target ${i} were left out.`,
      );
      if (normSparse === undefined) {
        targets.push({
          name,
          indices: posSparse.indices,
          positions: posSparse.values,
          normals: null,
        });
        continue;
      }
      if (normSparse !== null) {
        let sameIndices: boolean =
          posSparse.indices.length === normSparse.indices.length;
        if (sameIndices) {
          for (let k: number = 0; k < posSparse.indices.length; ++k) {
            if (posSparse.indices[k] !== normSparse.indices[k]) {
              sameIndices = false;
              break;
            }
          }
        }
        if (sameIndices) {
          targets.push({
            name,
            indices: posSparse.indices,
            positions: posSparse.values,
            normals: normSparse.values,
          });
          continue;
        }
        // Merge sorted sparse index lists for POSITION and NORMAL.
        const pIdx: Uint32Array = posSparse.indices;
        const nIdx: Uint32Array = normSparse.indices;
        let pi: number = 0;
        let ni: number = 0;
        let mergedCount: number = 0;
        while (pi < pIdx.length && ni < nIdx.length) {
          if (pIdx[pi]! < nIdx[ni]!) ++pi;
          else if (nIdx[ni]! < pIdx[pi]!) ++ni;
          else {
            ++pi;
            ++ni;
          }
          ++mergedCount;
        }
        mergedCount += pIdx.length - pi + (nIdx.length - ni);
        const mergedIndices: Uint32Array = new Uint32Array(mergedCount);
        const mergedPos: Float32Array = new Float32Array(mergedCount * 3);
        const mergedNorm: Float32Array = new Float32Array(mergedCount * 3);
        pi = 0;
        ni = 0;
        let out: number = 0;
        while (pi < pIdx.length || ni < nIdx.length) {
          const takePos: boolean =
            pi < pIdx.length &&
            (ni >= nIdx.length || pIdx[pi]! <= nIdx[ni]!);
          const takeNorm: boolean =
            ni < nIdx.length &&
            (pi >= pIdx.length || nIdx[ni]! <= pIdx[pi]!);
          mergedIndices[out] = takePos ? pIdx[pi]! : nIdx[ni]!;
          const dst: number = out * 3;
          if (takePos) {
            const src: number = pi * 3;
            mergedPos[dst] = posSparse.values[src]!;
            mergedPos[dst + 1] = posSparse.values[src + 1]!;
            mergedPos[dst + 2] = posSparse.values[src + 2]!;
            ++pi;
          }
          if (takeNorm) {
            const src: number = ni * 3;
            mergedNorm[dst] = normSparse.values[src]!;
            mergedNorm[dst + 1] = normSparse.values[src + 1]!;
            mergedNorm[dst + 2] = normSparse.values[src + 2]!;
            ++ni;
          }
          ++out;
        }
        targets.push({
          name,
          indices: mergedIndices,
          positions: mergedPos,
          normals: mergedNorm,
        });
        continue;
      }
    }

    const positions: Float32Array | null = readMorphDenseVec3(
      structure,
      posAccessor,
      vertexCount,
      findings,
      `Morph target ${i} was left out.`,
    );
    if (positions === null) {
      targets.push(zeroMorphTarget(name));
      continue;
    }
    let normals: Float32Array | null = null;
    if (typeof attrs.NORMAL === "number") {
      const normAccessor: number = attrs.NORMAL;
      if (
        matchesMorphVertexCount(
          structure,
          normAccessor,
          vertexCount,
          `${targetPath}.NORMAL`,
          `Normals of morph target ${i} were left out.`,
          findings,
        )
      ) {
        normals = readMorphDenseVec3(
          structure,
          normAccessor,
          vertexCount,
          findings,
          `Normals of morph target ${i} were left out.`,
        );
      }
    }
    targets.push({
      name,
      positions,
      normals,
    });
  }
  return targets.length > 0 ? targets : undefined;
}

function matchesMorphVertexCount(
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

function readMorphDenseVec3(
  structure: IGltfStructure,
  accessorIndex: number,
  vertexCount: number,
  findings: IAutoMovieGltfInspection.IFinding[],
  consequence: string,
): Float32Array | null {
  const raw: unknown = structure.source.accessors[accessorIndex];
  if (typeof raw === "object" && raw !== null && !Array.isArray(raw)) {
    const accessor: Record<string, unknown> = raw as Record<string, unknown>;
    if (
      accessor.bufferView === undefined &&
      accessor.sparse === undefined &&
      accessor.type === "VEC3" &&
      accessor.componentType === 5126 &&
      accessor.normalized !== true &&
      (accessor.byteOffset === undefined || accessor.byteOffset === 0) &&
      accessor.count === vertexCount
    )
      return new Float32Array(vertexCount * 3);
  }
  return takePart(
    findings,
    (): Float32Array => readAccessorFloat32(structure.source, accessorIndex),
    null,
    consequence,
  );
}

function zeroMorphTarget(name: string): IAutoMovieMeshMorphTarget {
  return {
    name,
    indices: new Uint32Array(0),
    positions: new Float32Array(0),
    normals: null,
  };
}
