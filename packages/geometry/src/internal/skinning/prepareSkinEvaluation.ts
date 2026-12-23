import type {
  IAutoMovieHelperBone,
  IAutoMovieHelperPose,
  IAutoMovieMesh,
  IAutoMovieMeshSkin,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import { prepareHelperLocals } from "../helper-joints/prepareHelperLocals";
import type { IJointTransform } from "./IJointTransform";
import type { IPostStrainMorph } from "./IPostStrainMorph";
import { prepareJointTransforms } from "./prepareJointTransforms";
import { prepareMorphedPositionsBuffer } from "./prepareMorphedPositionsBuffer";
import { prepareSkinOffsets } from "./prepareSkinOffsets";

/**
 * Resolve one pose, then evaluate the requested points and differentials
 * with the same affine blend. The reader is valid until the next pose.
 * Positions use source offsets. Matrices follow the selected vertex order
 * and can cover a prefix when contact extends a strain patch. One pose
 * has one driven rest surface. Extra samples at its normal boundary
 * request positions only where the first pass has not produced them.
 * A full CPU reader can supply a slot per source vertex to scatter the
 * same derivatives directly into the strain solve. A negative slot omits it.
 *
 * A skin with `correctives` moves its rest points by the pose before the
 * blend. A caller that already holds this pose's offsets supplies them, laid
 * out as the mesh's positions, and the network does not run again.
 */
export function prepareSkinEvaluation(
  mesh: IAutoMovieMesh,
  rest: readonly IAutoMovieResolvedBone[],
  helpers?: readonly IAutoMovieHelperBone[],
): (
  posed: readonly IAutoMovieResolvedBone[],
  helperPoses?: readonly IAutoMovieHelperPose[],
  residual?: IPostStrainMorph,
  offsets?: Float64Array,
) => (
  subset: ArrayLike<number> | undefined,
  matrices?: Float64Array,
  out?: Float64Array,
  morphWeights?: readonly (number | undefined)[],
  rotations?: Float64Array,
  needed?: Uint8Array,
  slots?: Int32Array,
) => void {
  const skin: IAutoMovieMeshSkin = mesh.skin!;
  const transforms: ReturnType<typeof prepareJointTransforms> =
    prepareJointTransforms(skin.joints, rest, skin.rollHelpers, helpers);
  const locals: ReturnType<typeof prepareHelperLocals> = prepareHelperLocals(
    helpers ?? [],
    rest,
  );
  const helperPose: Parameters<typeof locals>[0] = {};
  const count: number = mesh.positions.length / 3;
  const stride: number = skin.influences ?? 4;
  const indices: Int32Array = Int32Array.from(skin.boneIndices);
  const weights: Float64Array = Float64Array.from(skin.weights);
  const dual: boolean = skin.method === "dual-quaternion";
  const jointCount: number = skin.joints.length;
  const pivots: Int32Array = new Int32Array(dual ? count : 0);
  for (let vertex: number = 0; vertex < count; ++vertex) {
    const base: number = stride * vertex;
    let best: number = base;
    let sum: number = 0;
    for (let i: number = base; i < base + stride; ++i) {
      sum += weights[i]!;
      if (dual && weights[i]! > weights[best]!) best = i;
    }
    if (dual) pivots[vertex] = indices[best]!;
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
  const jScaled: Uint8Array = new Uint8Array(dual ? jointCount : 0);
  const rotation: Float64Array = new Float64Array(9);
  const scale: Float64Array = new Float64Array(dual ? 9 : 0);
  const map: Float64Array = new Float64Array(12);
  let anyScaled: boolean = false;
  let joints: readonly IJointTransform[];
  let bones: readonly IAutoMovieResolvedBone[];
  let shift: Float64Array | undefined;
  let correct: ReturnType<typeof prepareSkinOffsets> | undefined;
  let surface: Float64Array | undefined;
  let vectors: Float64Array | undefined;
  let morph: ReturnType<typeof prepareMorphedPositionsBuffer> | undefined;
  return (
    posed: readonly IAutoMovieResolvedBone[],
    helperPoses?: readonly IAutoMovieHelperPose[],
    residual?: IPostStrainMorph,
    offsets?: Float64Array,
  ): typeof evaluate => {
    bones = posed;
    shift = offsets;
    helperPose.helpers = helperPoses as IAutoMovieHelperPose[] | undefined;
    joints = transforms(posed, locals(helperPose, posed));
    surface = undefined;
    vectors =
      residual === undefined
        ? undefined
        : (morph ??= prepareMorphedPositionsBuffer(mesh))(
            residual.weights,
            residual.vectors,
          );
    if (dual) {
      anyScaled = false;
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
        if (joint.scaled) {
          jScaled[j] = 1;
          anyScaled = true;
        } else {
          jScaled[j] = 0;
        }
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
      writeRotation(q.x, q.y, q.z, q.w);
      if (!ready[index])
        composeAt(paletteData, pOff, joint.scaled ? joint.stretch : undefined);
      if (length === 12) {
        paletteData[pOff + 9] = joint.translation.x;
        paletteData[pOff + 10] = joint.translation.y;
        paletteData[pOff + 11] = joint.translation.z;
        if (joint.scaled)
          translateAt(
            paletteData,
            pOff,
            joint.offset.x,
            joint.offset.y,
            joint.offset.z,
          );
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
    rotations?: Float64Array,
    needed?: Uint8Array,
    slots?: Int32Array,
  ): void {
    const positions: Float64Array | undefined =
      out === undefined
        ? undefined
        : (surface ??= (morph ??= prepareMorphedPositionsBuffer(mesh))(
            morphWeights,
          ));
    if (positions !== undefined && skin.correctives !== undefined)
      shift ??= (correct ??= prepareSkinOffsets(mesh, rest, helpers))(
        bones,
        helperPose.helpers,
      );
    const length: number = subset?.length ?? count;

    // Fast scalar-register path for pure position skinning (prepareSkinMesh /
    // prepareSkinMeshInto) without Jacobian/rotation/residual outputs.
    if (
      out !== undefined &&
      positions !== undefined &&
      matrices === undefined &&
      rotations === undefined &&
      vectors === undefined &&
      needed === undefined
    ) {
      const activeShift: Float64Array | undefined = shift;
      if (dual && !anyScaled) {
        for (let at: number = 0; at < length; ++at) {
          const vertex: number = subset !== undefined ? subset[at]! : at;
          const pOff: number = pivots[vertex]! * 8;
          const px: number = jRotDual[pOff]!;
          const py: number = jRotDual[pOff + 1]!;
          const pz: number = jRotDual[pOff + 2]!;
          const pw: number = jRotDual[pOff + 3]!;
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
            const qx: number = jRotDual[jOff]!;
            const qy: number = jRotDual[jOff + 1]!;
            const qz: number = jRotDual[jOff + 2]!;
            const qw: number = jRotDual[jOff + 3]!;
            const aligned: number =
              qx * px + qy * py + qz * pz + qw * pw < 0 ? -weight : weight;
            rx += aligned * qx;
            ry += aligned * qy;
            rz += aligned * qz;
            rw += aligned * qw;
            dx += aligned * jRotDual[jOff + 4]!;
            dy += aligned * jRotDual[jOff + 5]!;
            dz += aligned * jRotDual[jOff + 6]!;
            dw += aligned * jRotDual[jOff + 7]!;
          }
          const inv: number = 1 / Math.hypot(rx, ry, rz, rw);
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
        return;
      }
      if (!dual) {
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
        return;
      }
    }

    for (let at: number = 0; at < length; ++at) {
      const vertex: number = subset !== undefined ? subset[at]! : at;
      const point: boolean =
        out !== undefined && (needed === undefined || !!needed[vertex]);
      if (dual) blendDual(vertex, point);
      else blendLinear(vertex, point);
      if (rotations !== undefined && 9 * at < rotations.length)
        rotations.set(rotation, 9 * at);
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
      if (shift !== undefined) {
        x += shift[offset]!;
        y += shift[offset + 1]!;
        z += shift[offset + 2]!;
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
    const pOff: number = pivots[vertex]! * 8;
    const px: number = jRotDual[pOff]!;
    const py: number = jRotDual[pOff + 1]!;
    const pz: number = jRotDual[pOff + 2]!;
    const pw: number = jRotDual[pOff + 3]!;
    let rx: number = 0;
    let ry: number = 0;
    let rz: number = 0;
    let rw: number = 0;
    let dx: number = 0;
    let dy: number = 0;
    let dz: number = 0;
    let dw: number = 0;
    let ox: number = 0;
    let oy: number = 0;
    let oz: number = 0;
    let scaled: boolean = false;
    const base: number = stride * vertex;
    const end: number = base + stride;
    for (let k: number = base; k < end; ++k) {
      const weight: number = weights[k]!;
      if (!weight) continue;
      const jointIdx: number = indices[k]!;
      if (anyScaled && jScaled[jointIdx] === 1) {
        const joint: IJointTransform = joints[jointIdx]!;
        if (!scaled) {
          scale.fill(0);
          scale[0] = 1;
          scale[4] = 1;
          scale[8] = 1;
          scaled = true;
        }
        const stretch: Float64Array = joint.stretch;
        for (let j: number = 0; j < 9; ++j)
          scale[j] = scale[j]! + weight * (stretch[j]! - (j % 4 === 0 ? 1 : 0));
        if (point) {
          ox += weight * joint.offset.x;
          oy += weight * joint.offset.y;
          oz += weight * joint.offset.z;
        }
      }
      const jOff: number = jointIdx * 8;
      const qx: number = jRotDual[jOff]!;
      const qy: number = jRotDual[jOff + 1]!;
      const qz: number = jRotDual[jOff + 2]!;
      const qw: number = jRotDual[jOff + 3]!;
      const aligned: number =
        qx * px + qy * py + qz * pz + qw * pw < 0 ? -weight : weight;
      rx += aligned * qx;
      ry += aligned * qy;
      rz += aligned * qz;
      rw += aligned * qw;
      if (point) {
        dx += aligned * jRotDual[jOff + 4]!;
        dy += aligned * jRotDual[jOff + 5]!;
        dz += aligned * jRotDual[jOff + 6]!;
        dw += aligned * jRotDual[jOff + 7]!;
      }
    }
    const inv: number = 1 / Math.hypot(rx, ry, rz, rw);
    writeRotation(rx * inv, ry * inv, rz * inv, rw * inv);
    composeAt(map, 0, scaled ? scale : undefined);
    if (!point) return;
    const factor: number = 2 * inv * inv;
    map[9] = factor * (rw * dx - dw * rx + ry * dz - rz * dy);
    map[10] = factor * (rw * dy - dw * ry + rz * dx - rx * dz);
    map[11] = factor * (rw * dz - dw * rz + rx * dy - ry * dx);
    if (scaled) translateAt(map, 0, ox, oy, oz);
  }

  /** Carry the bind-space scale's offset through the rigid rotation. */
  function translateAt(
    m: Float64Array,
    offset: number,
    x: number,
    y: number,
    z: number,
  ): void {
    m[offset + 9] =
      m[offset + 9]! + rotation[0]! * x + rotation[1]! * y + rotation[2]! * z;
    m[offset + 10] =
      m[offset + 10]! + rotation[3]! * x + rotation[4]! * y + rotation[5]! * z;
    m[offset + 11] =
      m[offset + 11]! + rotation[6]! * x + rotation[7]! * y + rotation[8]! * z;
  }

  function composeAt(
    m: Float64Array,
    offset: number,
    stretch?: Float64Array,
  ): void {
    if (stretch === undefined) {
      for (let i: number = 0; i < 9; ++i) m[offset + i] = rotation[i]!;
      return;
    }
    for (let i: number = 0; i < 9; i += 3)
      for (let j: number = 0; j < 3; ++j)
        m[offset + i + j] =
          rotation[i]! * stretch[j]! +
          rotation[i + 1]! * stretch[3 + j]! +
          rotation[i + 2]! * stretch[6 + j]!;
  }

  function writeRotation(x: number, y: number, z: number, w: number): void {
    const xx: number = x * x;
    const yy: number = y * y;
    const zz: number = z * z;
    const xy: number = x * y;
    const xz: number = x * z;
    const yz: number = y * z;
    const wx: number = w * x;
    const wy: number = w * y;
    const wz: number = w * z;
    rotation[0] = 1 - 2 * (yy + zz);
    rotation[1] = 2 * (xy - wz);
    rotation[2] = 2 * (xz + wy);
    rotation[3] = 2 * (xy + wz);
    rotation[4] = 1 - 2 * (xx + zz);
    rotation[5] = 2 * (yz - wx);
    rotation[6] = 2 * (xz - wy);
    rotation[7] = 2 * (yz + wx);
    rotation[8] = 1 - 2 * (xx + yy);
  }
}
