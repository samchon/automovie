import {
  AutoMovieGeometryMath,
  AutoMovieGeometryMatrix4,
} from "@automovie/geometry";
import type {
  IAutoMovieMeshMorphTarget,
  IAutoMovieMeshSkin,
} from "@automovie/interface";

import type { IAutoMovieGltfInspection } from "../../../model/IAutoMovieGltfInspection";
import { takePart } from "../../fault/takePart";
import type { IGltfStructure } from "../../gltf/IGltfStructure";
import { readAccessor } from "../../gltf/accessor/readAccessor";
import { admitSkinSets } from "../../gltf/skin/admitSkinSets";

/**
 * Decode a glTF skinned primitive and rebind its rest positions, normals and
 * morph targets into the target rig's rest pose.
 */
export function decodeExternalPrimitiveSkin(
  structure: IGltfStructure,
  attributes: Record<string, unknown>,
  rawSkin: Record<string, unknown>,
  gltfSkin: IAutoMovieGltfInspection.ISkin,
  meshWorld: number[],
  nodeToLink: ReadonlyMap<number, string>,
  skinRestMatrices: ReadonlyMap<string, number[]>,
  positions: Float32Array,
  normals: Float32Array | null,
  targets: readonly IAutoMovieMeshMorphTarget[] | undefined,
  vertexCount: number,
  findings: IAutoMovieGltfInspection.IFinding[],
): {
  readonly skin: IAutoMovieMeshSkin;
  readonly positions: Float32Array;
  readonly normals: Float32Array | null;
  readonly targets: IAutoMovieMeshMorphTarget[] | undefined;
} | null {
  const sets = takePart(
    findings,
    () => admitSkinSets(attributes, structure.source.accessors, "primitive"),
    [],
    "The skin was read rigidly.",
  );
  if (sets.length === 0) return null;

  const skinJoints: number[] = Array.isArray(rawSkin.joints)
    ? (rawSkin.joints as number[])
    : gltfSkin.joints;
  let ibmsRaw: Float64Array | null = null;
  if (typeof rawSkin.inverseBindMatrices === "number") {
    const ibmAccessor: number = rawSkin.inverseBindMatrices;
    const readIbms: Float64Array | null = takePart(
      findings,
      (): Float64Array => readAccessor(structure.source, ibmAccessor),
      null,
      "The skin was read rigidly.",
    );
    if (readIbms === null) return null;
    ibmsRaw = readIbms;
  }

  const identity: number[] = AutoMovieGeometryMatrix4.identity();
  const palette: string[] = [];
  const paletteIndexByLink: Map<string, number> = new Map();
  const slotToPalette: number[] = new Array<number>(skinJoints.length).fill(-1);
  const slotRestTransform: (readonly number[] | null)[] = new Array<
    readonly number[] | null
  >(skinJoints.length).fill(null);

  for (let slot: number = 0; slot < skinJoints.length; ++slot) {
    const nodeIndex: number = skinJoints[slot]!;
    const linkId: string | undefined = nodeToLink.get(nodeIndex);
    if (linkId === undefined) continue;
    let pIndex: number | undefined = paletteIndexByLink.get(linkId);
    if (pIndex === undefined) {
      pIndex = palette.length;
      palette.push(linkId);
      paletteIndexByLink.set(linkId, pIndex);
    }
    slotToPalette[slot] = pIndex;
    const rigRest: number[] | undefined = skinRestMatrices.get(linkId);
    if (rigRest) {
      // Per glTF 2.0 §3.7.3.1, omitted inverseBindMatrices default to identity matrices.
      const ibm: number[] =
        ibmsRaw && (slot + 1) * 16 <= ibmsRaw.length
          ? Array.from(ibmsRaw.subarray(slot * 16, slot * 16 + 16))
          : identity;
      // R_j * IBM_j maps mesh-space bind vertices into the target rig's rest pose.
      slotRestTransform[slot] = AutoMovieGeometryMatrix4.multiply(rigRest, ibm);
    }
  }
  if (palette.length === 0) {
    findings.push({
      path: "skin",
      reason:
        "No joint of the external skin matched the target rig; the surface was read rigidly.",
    });
    return null;
  }

  const influencesPerVertex: number = sets.length * 4;
  const rawSets: {
    readonly joints: Float64Array;
    readonly weights: Float64Array;
  }[] = [];
  for (const { joints, weights } of sets) {
    const readJoints: Float64Array | null = takePart(
      findings,
      (): Float64Array => readAccessor(structure.source, joints),
      null,
      "The skin was read rigidly.",
    );
    const readWeights: Float64Array | null = takePart(
      findings,
      (): Float64Array => readAccessor(structure.source, weights),
      null,
      "The skin was read rigidly.",
    );
    if (readJoints === null || readWeights === null) return null;
    rawSets.push({ joints: readJoints, weights: readWeights });
  }

  const boneIndices: Uint16Array = new Uint16Array(
    vertexCount * influencesPerVertex,
  );
  const outWeights: Float32Array = new Float32Array(
    vertexCount * influencesPerVertex,
  );
  const outPositions: Float32Array = new Float32Array(positions.length);
  const outNormals: Float32Array | null = normals
    ? new Float32Array(normals.length)
    : null;
  const needsNormals: boolean =
    outNormals !== null ||
    (targets !== undefined &&
      targets.some(
        (target: IAutoMovieMeshMorphTarget): boolean => target.normals !== null,
      ));
  const outTargets:
    | {
        readonly name: string;
        readonly indices?: Uint32Array | number[] | null;
        readonly positions: Float32Array;
        readonly normals: Float32Array | null;
      }[]
    | undefined =
    targets && targets.length > 0
      ? targets.map((target: IAutoMovieMeshMorphTarget) => ({
          name: target.name,
          ...(target.indices ? { indices: target.indices } : {}),
          positions: new Float32Array(target.positions.length),
          normals: target.normals
            ? new Float32Array(target.normals.length)
            : null,
        }))
      : undefined;
  const targetCursors: Int32Array | null =
    targets && targets.length > 0 ? new Int32Array(targets.length) : null;
  const worldNormalMatrix: readonly number[] | null = needsNormals
    ? AutoMovieGeometryMatrix4.normalMatrix(meshWorld)
    : null;
  const blendedScratch: number[] = [
    1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1,
  ];

  for (let v: number = 0; v < vertexCount; ++v) {
    const base: number = v * influencesPerVertex;
    let sum: number = 0;
    let m0: number = 0,
      m1: number = 0,
      m2: number = 0;
    let m4: number = 0,
      m5: number = 0,
      m6: number = 0;
    let m8: number = 0,
      m9: number = 0,
      m10: number = 0;
    let m12: number = 0,
      m13: number = 0,
      m14: number = 0;

    let slotCursor: number = 0;
    for (const set of rawSets) {
      for (let k: number = 0; k < 4; ++k) {
        const w: number = set.weights[v * 4 + k]!;
        const s: number = Math.round(set.joints[v * 4 + k]!);
        const mapped: number =
          s >= 0 && s < slotToPalette.length ? slotToPalette[s]! : -1;
        if (w > 0 && mapped >= 0) {
          boneIndices[base + slotCursor] = mapped;
          outWeights[base + slotCursor] = w;
          sum += w;
          const t: readonly number[] | null = slotRestTransform[s] ?? null;
          if (t) {
            m0 += w * t[0]!;
            m1 += w * t[1]!;
            m2 += w * t[2]!;
            m4 += w * t[4]!;
            m5 += w * t[5]!;
            m6 += w * t[6]!;
            m8 += w * t[8]!;
            m9 += w * t[9]!;
            m10 += w * t[10]!;
            m12 += w * t[12]!;
            m13 += w * t[13]!;
            m14 += w * t[14]!;
          }
        }
        ++slotCursor;
      }
    }

    const px: number = positions[v * 3]!;
    const py: number = positions[v * 3 + 1]!;
    const pz: number = positions[v * 3 + 2]!;
    if (sum > 0) {
      const inv: number = 1 / sum;
      for (let k: number = 0; k < influencesPerVertex; ++k)
        outWeights[base + k] = outWeights[base + k]! * inv;
      m0 *= inv;
      m1 *= inv;
      m2 *= inv;
      m4 *= inv;
      m5 *= inv;
      m6 *= inv;
      m8 *= inv;
      m9 *= inv;
      m10 *= inv;
      m12 *= inv;
      m13 *= inv;
      m14 *= inv;
      outPositions[v * 3] = m0 * px + m4 * py + m8 * pz + m12;
      outPositions[v * 3 + 1] = m1 * px + m5 * py + m9 * pz + m13;
      outPositions[v * 3 + 2] = m2 * px + m6 * py + m10 * pz + m14;
      let nm: readonly number[] | null = null;
      if (needsNormals) {
        blendedScratch[0] = m0;
        blendedScratch[1] = m1;
        blendedScratch[2] = m2;
        blendedScratch[4] = m4;
        blendedScratch[5] = m5;
        blendedScratch[6] = m6;
        blendedScratch[8] = m8;
        blendedScratch[9] = m9;
        blendedScratch[10] = m10;
        nm = AutoMovieGeometryMatrix4.normalMatrix(blendedScratch);
      }
      let baseNormalScale: number = 0;
      if (normals && outNormals) {
        const nx: number = normals[v * 3]!;
        const ny: number = normals[v * 3 + 1]!;
        const nz: number = normals[v * 3 + 2]!;
        const tx: number = nm
          ? nm[0]! * nx + nm[1]! * ny + nm[2]! * nz
          : m0 * nx + m4 * ny + m8 * nz;
        const ty: number = nm
          ? nm[3]! * nx + nm[4]! * ny + nm[5]! * nz
          : m1 * nx + m5 * ny + m9 * nz;
        const tz: number = nm
          ? nm[6]! * nx + nm[7]! * ny + nm[8]! * nz
          : m2 * nx + m6 * ny + m10 * nz;
        const len: number = AutoMovieGeometryMath.hypot(tx, ty, tz);
        baseNormalScale = len;
        if (len > 0) {
          outNormals[v * 3] = tx / len;
          outNormals[v * 3 + 1] = ty / len;
          outNormals[v * 3 + 2] = tz / len;
        } else {
          outNormals[v * 3] = nx;
          outNormals[v * 3 + 1] = ny;
          outNormals[v * 3 + 2] = nz;
        }
      }
      if (targets && outTargets) {
        const normalInvScale: number =
          baseNormalScale > 0 ? 1 / baseNormalScale : 1;
        for (let t: number = 0; t < targets.length; ++t) {
          const src: IAutoMovieMeshMorphTarget = targets[t]!;
          const dst = outTargets[t]!;
          let offset: number;
          if (src.indices) {
            const cursor: number = targetCursors![t]!;
            if (cursor >= src.indices.length || src.indices[cursor] !== v)
              continue;
            offset = cursor * 3;
            targetCursors![t] = cursor + 1;
          } else {
            offset = v * 3;
          }
          if (offset + 2 < src.positions.length) {
            const dx: number = src.positions[offset]!;
            const dy: number = src.positions[offset + 1]!;
            const dz: number = src.positions[offset + 2]!;
            if (dx !== 0 || dy !== 0 || dz !== 0) {
              dst.positions[offset] = m0 * dx + m4 * dy + m8 * dz;
              dst.positions[offset + 1] = m1 * dx + m5 * dy + m9 * dz;
              dst.positions[offset + 2] = m2 * dx + m6 * dy + m10 * dz;
            }
          }
          if (src.normals && dst.normals && offset + 2 < src.normals.length) {
            const dnx: number = src.normals[offset]!;
            const dny: number = src.normals[offset + 1]!;
            const dnz: number = src.normals[offset + 2]!;
            if (dnx !== 0 || dny !== 0 || dnz !== 0) {
              const tnx: number = nm
                ? nm[0]! * dnx + nm[1]! * dny + nm[2]! * dnz
                : m0 * dnx + m4 * dny + m8 * dnz;
              const tny: number = nm
                ? nm[3]! * dnx + nm[4]! * dny + nm[5]! * dnz
                : m1 * dnx + m5 * dny + m9 * dnz;
              const tnz: number = nm
                ? nm[6]! * dnx + nm[7]! * dny + nm[8]! * dnz
                : m2 * dnx + m6 * dny + m10 * dnz;
              dst.normals[offset] = tnx * normalInvScale;
              dst.normals[offset + 1] = tny * normalInvScale;
              dst.normals[offset + 2] = tnz * normalInvScale;
            }
          }
        }
      }
    } else {
      // Unweighted vertex stays at its mesh-world place and attaches to palette[0].
      boneIndices[base] = 0;
      outWeights[base] = 1;
      outPositions[v * 3] =
        meshWorld[0]! * px +
        meshWorld[4]! * py +
        meshWorld[8]! * pz +
        meshWorld[12]!;
      outPositions[v * 3 + 1] =
        meshWorld[1]! * px +
        meshWorld[5]! * py +
        meshWorld[9]! * pz +
        meshWorld[13]!;
      outPositions[v * 3 + 2] =
        meshWorld[2]! * px +
        meshWorld[6]! * py +
        meshWorld[10]! * pz +
        meshWorld[14]!;
      let baseNormalScale: number = 0;
      if (normals && outNormals) {
        const nx: number = normals[v * 3]!;
        const ny: number = normals[v * 3 + 1]!;
        const nz: number = normals[v * 3 + 2]!;
        if (worldNormalMatrix) {
          const tx: number =
            worldNormalMatrix[0]! * nx +
            worldNormalMatrix[1]! * ny +
            worldNormalMatrix[2]! * nz;
          const ty: number =
            worldNormalMatrix[3]! * nx +
            worldNormalMatrix[4]! * ny +
            worldNormalMatrix[5]! * nz;
          const tz: number =
            worldNormalMatrix[6]! * nx +
            worldNormalMatrix[7]! * ny +
            worldNormalMatrix[8]! * nz;
          const len: number = AutoMovieGeometryMath.hypot(tx, ty, tz);
          baseNormalScale = len;
          if (len > 0) {
            outNormals[v * 3] = tx / len;
            outNormals[v * 3 + 1] = ty / len;
            outNormals[v * 3 + 2] = tz / len;
          } else {
            outNormals[v * 3] = nx;
            outNormals[v * 3 + 1] = ny;
            outNormals[v * 3 + 2] = nz;
          }
        } else {
          outNormals[v * 3] = nx;
          outNormals[v * 3 + 1] = ny;
          outNormals[v * 3 + 2] = nz;
        }
      }
      if (targets && outTargets) {
        const normalInvScale: number =
          baseNormalScale > 0 ? 1 / baseNormalScale : 1;
        for (let t: number = 0; t < targets.length; ++t) {
          const src: IAutoMovieMeshMorphTarget = targets[t]!;
          const dst = outTargets[t]!;
          let offset: number;
          if (src.indices) {
            const cursor: number = targetCursors![t]!;
            if (cursor >= src.indices.length || src.indices[cursor] !== v)
              continue;
            offset = cursor * 3;
            targetCursors![t] = cursor + 1;
          } else {
            offset = v * 3;
          }
          if (offset + 2 < src.positions.length) {
            const dx: number = src.positions[offset]!;
            const dy: number = src.positions[offset + 1]!;
            const dz: number = src.positions[offset + 2]!;
            if (dx !== 0 || dy !== 0 || dz !== 0) {
              dst.positions[offset] =
                meshWorld[0]! * dx + meshWorld[4]! * dy + meshWorld[8]! * dz;
              dst.positions[offset + 1] =
                meshWorld[1]! * dx + meshWorld[5]! * dy + meshWorld[9]! * dz;
              dst.positions[offset + 2] =
                meshWorld[2]! * dx + meshWorld[6]! * dy + meshWorld[10]! * dz;
            }
          }
          if (src.normals && dst.normals && offset + 2 < src.normals.length) {
            const dnx: number = src.normals[offset]!;
            const dny: number = src.normals[offset + 1]!;
            const dnz: number = src.normals[offset + 2]!;
            if (dnx !== 0 || dny !== 0 || dnz !== 0) {
              if (worldNormalMatrix) {
                dst.normals[offset] =
                  (worldNormalMatrix[0]! * dnx +
                    worldNormalMatrix[1]! * dny +
                    worldNormalMatrix[2]! * dnz) *
                  normalInvScale;
                dst.normals[offset + 1] =
                  (worldNormalMatrix[3]! * dnx +
                    worldNormalMatrix[4]! * dny +
                    worldNormalMatrix[5]! * dnz) *
                  normalInvScale;
                dst.normals[offset + 2] =
                  (worldNormalMatrix[6]! * dnx +
                    worldNormalMatrix[7]! * dny +
                    worldNormalMatrix[8]! * dnz) *
                  normalInvScale;
              } else {
                dst.normals[offset] = dnx;
                dst.normals[offset + 1] = dny;
                dst.normals[offset + 2] = dnz;
              }
            }
          }
        }
      }
    }
  }

  return {
    skin: {
      ...(influencesPerVertex !== 4 ? { influences: influencesPerVertex } : {}),
      joints: palette,
      boneIndices,
      weights: outWeights,
    },
    positions: outPositions,
    normals: outNormals,
    targets: outTargets,
  };
}
