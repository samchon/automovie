import {
  AutoMovieGeometryMath,
  AutoMovieGeometryMatrix4,
} from "@automovie/geometry";
import type { IAutoMovieMeshMorphTarget } from "@automovie/interface";

/**
 * Bake an affine 4x4 transform into rigid mesh positions, normals, morph
 * targets and triangle winding (reversing winding on negative determinant).
 */
export function bakeExternalMatrix(
  positions: Float32Array,
  normals: Float32Array | null,
  targets: readonly IAutoMovieMeshMorphTarget[] | undefined,
  indices: Uint32Array | null,
  m: readonly number[],
): {
  readonly positions: Float32Array;
  readonly normals: Float32Array | null;
  readonly targets: IAutoMovieMeshMorphTarget[] | undefined;
  readonly indices: Uint32Array | null;
} {
  const outPos: Float32Array = new Float32Array(positions.length);
  for (let i: number = 0; i < positions.length; i += 3) {
    const x: number = positions[i]!;
    const y: number = positions[i + 1]!;
    const z: number = positions[i + 2]!;
    outPos[i] = m[0]! * x + m[4]! * y + m[8]! * z + m[12]!;
    outPos[i + 1] = m[1]! * x + m[5]! * y + m[9]! * z + m[13]!;
    outPos[i + 2] = m[2]! * x + m[6]! * y + m[10]! * z + m[14]!;
  }
  const det3: number =
    m[0]! * (m[5]! * m[10]! - m[6]! * m[9]!) +
    m[4]! * (m[2]! * m[9]! - m[1]! * m[10]!) +
    m[8]! * (m[1]! * m[6]! - m[2]! * m[5]!);
  const needsNormals: boolean =
    normals !== null ||
    (targets !== undefined &&
      targets.some(
        (target: IAutoMovieMeshMorphTarget): boolean => target.normals !== null,
      ));
  const normalMatrix: readonly number[] | null = needsNormals
    ? AutoMovieGeometryMatrix4.normalMatrix(m)
    : null;
  let outIndices: Uint32Array | null = indices;
  if (det3 < 0) {
    if (indices !== null) {
      outIndices = new Uint32Array(indices);
      for (let i: number = 0; i + 2 < outIndices.length; i += 3) {
        const tmp: number = outIndices[i + 1]!;
        outIndices[i + 1] = outIndices[i + 2]!;
        outIndices[i + 2] = tmp;
      }
    } else {
      const vertexCount: number = positions.length / 3;
      const triCount: number = Math.floor(vertexCount / 3);
      outIndices = new Uint32Array(triCount * 3);
      for (let i: number = 0; i < triCount * 3; i += 3) {
        outIndices[i] = i;
        outIndices[i + 1] = i + 2;
        outIndices[i + 2] = i + 1;
      }
    }
  }
  let outNorm: Float32Array | null = null;
  let baseNormalScales: Float64Array | null = null;
  if (normals) {
    outNorm = new Float32Array(normals.length);
    baseNormalScales = new Float64Array(normals.length / 3);
    for (let i: number = 0; i < normals.length; i += 3) {
      const x: number = normals[i]!;
      const y: number = normals[i + 1]!;
      const z: number = normals[i + 2]!;
      const tx: number = normalMatrix
        ? normalMatrix[0]! * x + normalMatrix[1]! * y + normalMatrix[2]! * z
        : m[0]! * x + m[4]! * y + m[8]! * z;
      const ty: number = normalMatrix
        ? normalMatrix[3]! * x + normalMatrix[4]! * y + normalMatrix[5]! * z
        : m[1]! * x + m[5]! * y + m[9]! * z;
      const tz: number = normalMatrix
        ? normalMatrix[6]! * x + normalMatrix[7]! * y + normalMatrix[8]! * z
        : m[2]! * x + m[6]! * y + m[10]! * z;
      const len: number = AutoMovieGeometryMath.hypot(tx, ty, tz);
      baseNormalScales[i / 3] = len;
      if (len > 0) {
        outNorm[i] = tx / len;
        outNorm[i + 1] = ty / len;
        outNorm[i + 2] = tz / len;
      } else {
        outNorm[i] = x;
        outNorm[i + 1] = y;
        outNorm[i + 2] = z;
      }
    }
  }
  const outTargets: IAutoMovieMeshMorphTarget[] | undefined =
    targets && targets.length > 0
      ? targets.map(
          (target: IAutoMovieMeshMorphTarget): IAutoMovieMeshMorphTarget => {
            const dstPos: Float32Array = new Float32Array(
              target.positions.length,
            );
            for (let i: number = 0; i < target.positions.length; i += 3) {
              const dx: number = target.positions[i]!;
              const dy: number = target.positions[i + 1]!;
              const dz: number = target.positions[i + 2]!;
              if (dx !== 0 || dy !== 0 || dz !== 0) {
                dstPos[i] = m[0]! * dx + m[4]! * dy + m[8]! * dz;
                dstPos[i + 1] = m[1]! * dx + m[5]! * dy + m[9]! * dz;
                dstPos[i + 2] = m[2]! * dx + m[6]! * dy + m[10]! * dz;
              }
            }
            let dstNorm: Float32Array | null = null;
            if (target.normals) {
              dstNorm = new Float32Array(target.normals.length);
              for (let i: number = 0; i < target.normals.length; i += 3) {
                const dnx: number = target.normals[i]!;
                const dny: number = target.normals[i + 1]!;
                const dnz: number = target.normals[i + 2]!;
                if (dnx === 0 && dny === 0 && dnz === 0) continue;
                const tnx: number = normalMatrix
                  ? normalMatrix[0]! * dnx +
                    normalMatrix[1]! * dny +
                    normalMatrix[2]! * dnz
                  : m[0]! * dnx + m[4]! * dny + m[8]! * dnz;
                const tny: number = normalMatrix
                  ? normalMatrix[3]! * dnx +
                    normalMatrix[4]! * dny +
                    normalMatrix[5]! * dnz
                  : m[1]! * dnx + m[5]! * dny + m[9]! * dnz;
                const tnz: number = normalMatrix
                  ? normalMatrix[6]! * dnx +
                    normalMatrix[7]! * dny +
                    normalMatrix[8]! * dnz
                  : m[2]! * dnx + m[6]! * dny + m[10]! * dnz;
                const vertIdx: number = target.indices
                  ? target.indices[i / 3]!
                  : i / 3;
                const scale: number =
                  baseNormalScales && baseNormalScales[vertIdx]! > 0
                    ? 1 / baseNormalScales[vertIdx]!
                    : 1;
                dstNorm[i] = tnx * scale;
                dstNorm[i + 1] = tny * scale;
                dstNorm[i + 2] = tnz * scale;
              }
            }
            return {
              name: target.name,
              ...(target.indices ? { indices: target.indices } : {}),
              positions: dstPos,
              normals: dstNorm,
            };
          },
        )
      : undefined;
  return {
    positions: outPos,
    normals: outNorm,
    targets: outTargets,
    indices: outIndices,
  };
}
