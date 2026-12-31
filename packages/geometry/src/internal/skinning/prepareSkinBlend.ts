import type {
  IAutoMovieMesh,
  IAutoMovieMeshSkin,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { IJointTransform } from "./IJointTransform";
import type { IPostStrainMorph } from "./IPostStrainMorph";
import { prepareJointTransforms } from "./prepareJointTransforms";
import { prepareMorphedPositionsBuffer } from "./prepareMorphedPositionsBuffer";
import { shareSkinTransforms } from "./shareSkinTransforms";

/** Blend one pose, preparing any required offsets only on the first position read.
 * The fold patch uses this same blend without an offset source.
 *
 * Dual quaternions of several joints can cancel at a vertex. Their sum then has no direction
 * beyond its rounding, and the vertex follows the joint with the greatest weight, the first
 * one on a tie.
 */
export function prepareSkinBlend(
  mesh: IAutoMovieMesh,
  rest: readonly IAutoMovieResolvedBone[],
  prepareOffsets: ((
    mesh: IAutoMovieMesh,
    rest: readonly IAutoMovieResolvedBone[],
  ) => (
    posed: readonly IAutoMovieResolvedBone[],
    transforms?: ReturnType<typeof prepareJointTransforms>,
    requested?: ArrayLike<number>,
  ) => Float64Array) | undefined,
  transforms?: ReturnType<typeof prepareJointTransforms>,
): (
  posed: readonly IAutoMovieResolvedBone[],
  residual?: IPostStrainMorph,
  offsets?: Float64Array,
  current?: ReturnType<typeof prepareJointTransforms>,
) => (
  subset: ArrayLike<number> | undefined,
  matrices?: Float64Array,
  out?: Float64Array,
  morphWeights?: readonly (number | undefined)[],
  needed?: Uint8Array,
  slots?: Int32Array,
  plain?: Float64Array,
) => void {
  const skin: IAutoMovieMeshSkin = mesh.skin!;
  const count: number = mesh.positions.length / 3;
  const stride: number = skin.influences ?? 4;
  const indices: Int32Array = Int32Array.from(skin.boneIndices);
  const weights: Float64Array = Float64Array.from(skin.weights);
  const dual: boolean = skin.method === "dual-quaternion";
  const jointCount: number = skin.joints.length;
  // The weights add up to one and the quaternions are units. Each of the four sums of `stride`
  // products so rounds by at most `stride` half units, and their length by twice that.
  const cancelled: number = stride * Number.EPSILON;
  for (let vertex: number = 0; vertex < count; ++vertex) {
    const base: number = stride * vertex;
    let sum: number = 0;
    for (let i: number = base; i < base + stride; ++i) sum += weights[i]!;
    if (sum !== 1)
      for (let i: number = base; i < base + stride; ++i)
        weights[i] = weights[i]! / sum;
  }
  // Contiguous flat buffers for per-pose joint palettes (LBS) or packed
  // `[rx, ry, rz, rw, dx, dy, dz, dw]` rows (DQS).
  const paletteData: Float64Array = new Float64Array(
    dual ? 0 : jointCount * 12,
  );
  const ready: Uint8Array = new Uint8Array(dual ? 0 : jointCount);
  const jRotDual: Float64Array = new Float64Array(dual ? jointCount * 8 : 0);
  const shared = shareSkinTransforms(count, stride, indices, weights);
  let pose = 0;
  const direct = new Float64Array(12);
  let map: Float64Array = direct;
  let ownTransforms = transforms;
  let joints: readonly IJointTransform[];
  const resolvedJoints = (): readonly IJointTransform[] => joints;
  let bones: readonly IAutoMovieResolvedBone[];
  let shift: Float64Array | undefined;
  let correct: ReturnType<NonNullable<typeof prepareOffsets>> | undefined;
  let extra: IPostStrainMorph | undefined;
  let morph: ReturnType<typeof prepareMorphedPositionsBuffer> | undefined;
  return (
    posed: readonly IAutoMovieResolvedBone[],
    residual?: IPostStrainMorph,
    offsets?: Float64Array,
    current?: ReturnType<typeof prepareJointTransforms>,
  ): typeof evaluate => {
    bones = posed;
    shift = offsets;
    if (current) joints = current(posed);
    else {
      ownTransforms ??= prepareJointTransforms(skin.joints, rest);
      joints = ownTransforms(posed);
    }
    extra = residual;
    if (shared && ++pose > 0xffffffff) {
      shared.stamps.fill(0);
      pose = 1;
    }
    if (dual) {
      for (let j: number = 0; j < jointCount; ++j) {
        const joint: IJointTransform = joints[j]!;
        const q: IAutoMovieQuaternion = joint.rotation;
        const d: IAutoMovieQuaternion = joint.dual;
        const o: number = j * 8;
        jRotDual[o] = q.x;
        jRotDual[o + 1] = q.y;
        jRotDual[o + 2] = q.z;
        jRotDual[o + 3] = q.w;
        jRotDual[o + 4] = d.x;
        jRotDual[o + 5] = d.y;
        jRotDual[o + 6] = d.z;
        jRotDual[o + 7] = d.w;
      }
    } else {
      ready.fill(0);
    }
    return evaluate;
  };

  function ensurePalette(index: number, length: number): number {
    const pOff: number = index * 12;
    if (ready[index]! < length) {
      const joint: IJointTransform = joints[index]!;
      const q: IAutoMovieQuaternion = joint.rotation;
      if (!ready[index]) writeRotation(paletteData, pOff, q.x, q.y, q.z, q.w);
      if (length === 12) {
        paletteData[pOff + 9] = joint.translation.x;
        paletteData[pOff + 10] = joint.translation.y;
        paletteData[pOff + 11] = joint.translation.z;
      }
      ready[index] = length;
    }
    return pOff;
  }

  function evaluate(
    subset: ArrayLike<number> | undefined,
    matrices?: Float64Array,
    out?: Float64Array,
    morphWeights?: readonly (number | undefined)[],
    needed?: Uint8Array,
    slots?: Int32Array,
    plain?: Float64Array,
  ): void {
    const length: number = subset?.length ?? count;
    if (length === 0) return;
    let positions: Float64Array | undefined;
    let vectors: Float64Array | undefined;
    if (out !== undefined) {
      morph ??= prepareMorphedPositionsBuffer(mesh);
      positions = morph(morphWeights, undefined, subset, needed);
      if (extra) vectors = morph(extra.weights, extra.vectors, subset, needed);
    }
    // Offsets for a subset are valid for this read alone, so they are not kept
    // as the offsets of the pose.
    let moved: Float64Array | undefined = shift;
    if (
      positions !== undefined &&
      skin.correctives !== undefined &&
      prepareOffsets !== undefined &&
      moved === undefined
    ) {
      correct ??= prepareOffsets(mesh, rest);
      moved = correct(bones, resolvedJoints, subset);
      if (subset === undefined) shift = moved;
    }

    // Fast scalar-register path for pure position skinning (prepareSkinMesh /
    // prepareSkinMeshInto) without Jacobian/residual outputs.
    if (
      out !== undefined &&
      positions !== undefined &&
      matrices === undefined &&
      vectors === undefined &&
      shared === undefined &&
      needed === undefined &&
      plain === undefined
    ) {
      const activeShift: Float64Array | undefined = moved;
      if (dual) {
        for (let at: number = 0; at < length; ++at) {
          const vertex: number = subset !== undefined ? subset[at]! : at;
          let rx: number = 0;
          let ry: number = 0;
          let rz: number = 0;
          let rw: number = 0;
          let dx: number = 0;
          let dy: number = 0;
          let dz: number = 0;
          let dw: number = 0;
          const base: number = stride * vertex;
          const end: number = base + stride;
          for (let k: number = base; k < end; ++k) {
            const weight: number = weights[k]!;
            if (!weight) continue;
            const jOff: number = indices[k]! * 8;
            rx += weight * jRotDual[jOff]!;
            ry += weight * jRotDual[jOff + 1]!;
            rz += weight * jRotDual[jOff + 2]!;
            rw += weight * jRotDual[jOff + 3]!;
            dx += weight * jRotDual[jOff + 4]!;
            dy += weight * jRotDual[jOff + 5]!;
            dz += weight * jRotDual[jOff + 6]!;
            dw += weight * jRotDual[jOff + 7]!;
          }
          let size: number = hypotBinary64(rx, ry, rz, rw);
          if (size <= cancelled) {
            const jOff: number = heaviest(base, end);
            rx = jRotDual[jOff]!;
            ry = jRotDual[jOff + 1]!;
            rz = jRotDual[jOff + 2]!;
            rw = jRotDual[jOff + 3]!;
            dx = jRotDual[jOff + 4]!;
            dy = jRotDual[jOff + 5]!;
            dz = jRotDual[jOff + 6]!;
            dw = jRotDual[jOff + 7]!;
            size = hypotBinary64(rx, ry, rz, rw);
          }
          const inv: number = 1 / size;
          const nx: number = rx * inv;
          const ny: number = ry * inv;
          const nz: number = rz * inv;
          const nw: number = rw * inv;
          const xx: number = nx * nx;
          const yy: number = ny * ny;
          const zz: number = nz * nz;
          const xy: number = nx * ny;
          const xz: number = nx * nz;
          const yz: number = ny * nz;
          const wx: number = nw * nx;
          const wy: number = nw * ny;
          const wz: number = nw * nz;
          const r0: number = 1 - 2 * (yy + zz);
          const r1: number = 2 * (xy - wz);
          const r2: number = 2 * (xz + wy);
          const r3: number = 2 * (xy + wz);
          const r4: number = 1 - 2 * (xx + zz);
          const r5: number = 2 * (yz - wx);
          const r6: number = 2 * (xz - wy);
          const r7: number = 2 * (yz + wx);
          const r8: number = 1 - 2 * (xx + yy);
          const factor: number = 2 * inv * inv;
          const tx: number = factor * (rw * dx - dw * rx + ry * dz - rz * dy);
          const ty: number = factor * (rw * dy - dw * ry + rz * dx - rx * dz);
          const tz: number = factor * (rw * dz - dw * rz + rx * dy - ry * dx);
          const offset: number = 3 * vertex;
          let x: number = positions[offset]!;
          let y: number = positions[offset + 1]!;
          let z: number = positions[offset + 2]!;
          if (activeShift !== undefined) {
            x += activeShift[offset]!;
            y += activeShift[offset + 1]!;
            z += activeShift[offset + 2]!;
          }
          out[offset] = r0 * x + r1 * y + r2 * z + tx;
          out[offset + 1] = r3 * x + r4 * y + r5 * z + ty;
          out[offset + 2] = r6 * x + r7 * y + r8 * z + tz;
        }
      } else {
        for (let at: number = 0; at < length; ++at) {
          const vertex: number = subset !== undefined ? subset[at]! : at;
          let m0: number = 0;
          let m1: number = 0;
          let m2: number = 0;
          let m3: number = 0;
          let m4: number = 0;
          let m5: number = 0;
          let m6: number = 0;
          let m7: number = 0;
          let m8: number = 0;
          let m9: number = 0;
          let m10: number = 0;
          let m11: number = 0;
          const base: number = stride * vertex;
          const end: number = base + stride;
          for (let k: number = base; k < end; ++k) {
            const weight: number = weights[k]!;
            if (!weight) continue;
            const pOff: number = ensurePalette(indices[k]!, 12);
            m0 += weight * paletteData[pOff]!;
            m1 += weight * paletteData[pOff + 1]!;
            m2 += weight * paletteData[pOff + 2]!;
            m3 += weight * paletteData[pOff + 3]!;
            m4 += weight * paletteData[pOff + 4]!;
            m5 += weight * paletteData[pOff + 5]!;
            m6 += weight * paletteData[pOff + 6]!;
            m7 += weight * paletteData[pOff + 7]!;
            m8 += weight * paletteData[pOff + 8]!;
            m9 += weight * paletteData[pOff + 9]!;
            m10 += weight * paletteData[pOff + 10]!;
            m11 += weight * paletteData[pOff + 11]!;
          }
          const offset: number = 3 * vertex;
          let x: number = positions[offset]!;
          let y: number = positions[offset + 1]!;
          let z: number = positions[offset + 2]!;
          if (activeShift !== undefined) {
            x += activeShift[offset]!;
            y += activeShift[offset + 1]!;
            z += activeShift[offset + 2]!;
          }
          out[offset] = m0 * x + m1 * y + m2 * z + m9;
          out[offset + 1] = m3 * x + m4 * y + m5 * z + m10;
          out[offset + 2] = m6 * x + m7 * y + m8 * z + m11;
        }
      }
      return;
    }

    for (let at: number = 0; at < length; ++at) {
      const vertex: number = subset !== undefined ? subset[at]! : at;
      const point: boolean =
        out !== undefined && (needed === undefined || !!needed[vertex]);
      const slot = shared?.slots[vertex] ?? -1;
      if (shared && slot >= 0) {
        // The boundary can ask for a point after a matrix-only request
        // for the same row. Keep all twelve coefficients for this pose.
        shared.maps[slot] ??= new Float64Array(12);
        map = shared.maps[slot];
        if (shared.stamps[slot] !== pose) {
          if (dual) blendDual(vertex, true);
          else blendLinear(vertex, true);
          shared.stamps[slot] = pose;
        }
      } else {
        map = direct;
        if (dual) blendDual(vertex, point);
        else blendLinear(vertex, point);
      }
      if (matrices !== undefined) {
        const base: number = slots?.[vertex] ?? 9 * at;
        if (base >= 0 && base < matrices.length)
          for (let k: number = 0; k < 9; ++k) matrices[base + k] = map[k]!;
      }
      if (!point || out === undefined || positions === undefined) continue;
      const offset: number = 3 * vertex;
      // The first pass and its requested boundary read disjoint points.
      // For the same affine blend S(x + e) − S(x) = A e. A residual
      // carries no translation.
      if (vectors) {
        const a: number = vectors[offset]!;
        const b: number = vectors[offset + 1]!;
        const c: number = vectors[offset + 2]!;
        if (a || b || c) {
          vectors[offset] = map[0]! * a + map[1]! * b + map[2]! * c;
          vectors[offset + 1] = map[3]! * a + map[4]! * b + map[5]! * c;
          vectors[offset + 2] = map[6]! * a + map[7]! * b + map[8]! * c;
        }
      }
      let x: number = positions[offset]!;
      let y: number = positions[offset + 1]!;
      let z: number = positions[offset + 2]!;
      if (plain) {
        // A normal correction compares two images of the same face.
        // Both use this exact joint palette and vertex blend.
        plain[offset] = map[0]! * x + map[1]! * y + map[2]! * z + map[9]!;
        plain[offset + 1] = map[3]! * x + map[4]! * y + map[5]! * z + map[10]!;
        plain[offset + 2] = map[6]! * x + map[7]! * y + map[8]! * z + map[11]!;
      }
      if (moved !== undefined) {
        x += moved[offset]!;
        y += moved[offset + 1]!;
        z += moved[offset + 2]!;
      }
      // A stationary rim has only one image. Compare the actual inputs
      // including signed zero, since a caller can supply offsets on the rim.
      if (
        plain &&
        Object.is(x, positions[offset]) &&
        Object.is(y, positions[offset + 1]) &&
        Object.is(z, positions[offset + 2])
      ) {
        out[offset] = plain[offset]!;
        out[offset + 1] = plain[offset + 1]!;
        out[offset + 2] = plain[offset + 2]!;
        continue;
      }
      out[offset] = map[0]! * x + map[1]! * y + map[2]! * z + map[9]!;
      out[offset + 1] = map[3]! * x + map[4]! * y + map[5]! * z + map[10]!;
      out[offset + 2] = map[6]! * x + map[7]! * y + map[8]! * z + map[11]!;
    }
  }

  function blendLinear(vertex: number, point: boolean): void {
    // Sums in locals: a loop over the map's entries takes three times as long.
    const length: number = point ? 12 : 9;
    let m0: number = 0;
    let m1: number = 0;
    let m2: number = 0;
    let m3: number = 0;
    let m4: number = 0;
    let m5: number = 0;
    let m6: number = 0;
    let m7: number = 0;
    let m8: number = 0;
    let m9: number = 0;
    let m10: number = 0;
    let m11: number = 0;
    const base: number = stride * vertex;
    const end: number = base + stride;
    for (let k: number = base; k < end; ++k) {
      const weight: number = weights[k]!;
      if (!weight) continue;
      const pOff: number = ensurePalette(indices[k]!, length);
      m0 += weight * paletteData[pOff]!;
      m1 += weight * paletteData[pOff + 1]!;
      m2 += weight * paletteData[pOff + 2]!;
      m3 += weight * paletteData[pOff + 3]!;
      m4 += weight * paletteData[pOff + 4]!;
      m5 += weight * paletteData[pOff + 5]!;
      m6 += weight * paletteData[pOff + 6]!;
      m7 += weight * paletteData[pOff + 7]!;
      m8 += weight * paletteData[pOff + 8]!;
      if (!point) continue;
      m9 += weight * paletteData[pOff + 9]!;
      m10 += weight * paletteData[pOff + 10]!;
      m11 += weight * paletteData[pOff + 11]!;
    }
    map[0] = m0;
    map[1] = m1;
    map[2] = m2;
    map[3] = m3;
    map[4] = m4;
    map[5] = m5;
    map[6] = m6;
    map[7] = m7;
    map[8] = m8;
    if (!point) return;
    map[9] = m9;
    map[10] = m10;
    map[11] = m11;
  }

  function blendDual(vertex: number, point: boolean): void {
    let rx: number = 0;
    let ry: number = 0;
    let rz: number = 0;
    let rw: number = 0;
    let dx: number = 0;
    let dy: number = 0;
    let dz: number = 0;
    let dw: number = 0;
    const base: number = stride * vertex;
    const end: number = base + stride;
    for (let k: number = base; k < end; ++k) {
      const weight: number = weights[k]!;
      if (!weight) continue;
      const jOff: number = indices[k]! * 8;
      rx += weight * jRotDual[jOff]!;
      ry += weight * jRotDual[jOff + 1]!;
      rz += weight * jRotDual[jOff + 2]!;
      rw += weight * jRotDual[jOff + 3]!;
      if (point) {
        dx += weight * jRotDual[jOff + 4]!;
        dy += weight * jRotDual[jOff + 5]!;
        dz += weight * jRotDual[jOff + 6]!;
        dw += weight * jRotDual[jOff + 7]!;
      }
    }
    let size: number = hypotBinary64(rx, ry, rz, rw);
    if (size <= cancelled) {
      const jOff: number = heaviest(base, end);
      rx = jRotDual[jOff]!;
      ry = jRotDual[jOff + 1]!;
      rz = jRotDual[jOff + 2]!;
      rw = jRotDual[jOff + 3]!;
      dx = jRotDual[jOff + 4]!;
      dy = jRotDual[jOff + 5]!;
      dz = jRotDual[jOff + 6]!;
      dw = jRotDual[jOff + 7]!;
      size = hypotBinary64(rx, ry, rz, rw);
    }
    const inv: number = 1 / size;
    writeRotation(map, 0, rx * inv, ry * inv, rz * inv, rw * inv);
    if (!point) return;
    const factor: number = 2 * inv * inv;
    map[9] = factor * (rw * dx - dw * rx + ry * dz - rz * dy);
    map[10] = factor * (rw * dy - dw * ry + rz * dx - rx * dz);
    map[11] = factor * (rw * dz - dw * rz + rx * dy - ry * dx);
  }

  /** The packed row of the joint with the greatest weight, the first one on a tie. */
  function heaviest(base: number, end: number): number {
    let most: number = base;
    for (let k: number = base + 1; k < end; ++k)
      if (weights[k]! > weights[most]!) most = k;
    return 8 * indices[most]!;
  }

  /** Write the row-major matrix of a unit quaternion at `offset` of `m`. */
  function writeRotation(
    m: Float64Array,
    offset: number,
    x: number,
    y: number,
    z: number,
    w: number,
  ): void {
    const xx: number = x * x;
    const yy: number = y * y;
    const zz: number = z * z;
    const xy: number = x * y;
    const xz: number = x * z;
    const yz: number = y * z;
    const wx: number = w * x;
    const wy: number = w * y;
    const wz: number = w * z;
    m[offset] = 1 - 2 * (yy + zz);
    m[offset + 1] = 2 * (xy - wz);
    m[offset + 2] = 2 * (xz + wy);
    m[offset + 3] = 2 * (xy + wz);
    m[offset + 4] = 1 - 2 * (xx + zz);
    m[offset + 5] = 2 * (yz - wx);
    m[offset + 6] = 2 * (xz - wy);
    m[offset + 7] = 2 * (yz + wx);
    m[offset + 8] = 1 - 2 * (xx + yy);
  }
}
