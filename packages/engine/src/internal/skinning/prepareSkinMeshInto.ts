import type {
  AutoMovieHumanoidBone,
  IAutoMovieHelperBone,
  IAutoMovieHelperPose,
  IAutoMovieJointAxes,
  IAutoMovieMesh,
  IAutoMovieMeshSkin,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieTransform,
} from "@automovie/interface";

import { prepareHelperLocals } from "../helper-joints/prepareHelperLocals";
import type { IJointTransform } from "./IJointTransform";
import { prepareJointTransforms } from "./prepareJointTransforms";
import { prepareMorphedPositionsBuffer } from "./prepareMorphedPositionsBuffer";

/**
 * Prepare a zero-allocation skinning evaluator writing deformed vertex
 * positions `[x, y, z, ...]` directly into a caller-provided `Float64Array`.
 *
 * Supports linear and dual-quaternion skinning, VRM-style roll-constrained
 * twist helper joints (`skin.rollHelpers`), the skeleton's helpers posed by
 * the pose's `helpers` (`prepareHelperLocals`), and pre-skinning morph
 * targets. A scaled helper scales its skin in bind space before blending
 * (`prepareJointTransforms`): linear skinning applies each influence's scale
 * and rigid transform and blends the results; dual-quaternion skinning blends
 * the scaled points linearly, then applies the blended dual quaternion, Kavan
 * et al. 2008's two-phase skinning. A vertex no scaled joint influences skins
 * exactly as without scale.
 * An optional fifth evaluation argument restricts writes to the listed
 * source vertices at their original offsets.
 *
 * @param mesh The skinned mesh.
 * @param rest The skeleton's rest bones.
 * @param helpers The skeleton's helpers, parents before children.
 * @param jointAxes Clinical axes of the helpers' twist-swing sources, as
 *   `AutoMovieEngineKinematics.skeletonJointAxes` merges them.
 */
export function prepareSkinMeshInto(
  mesh: IAutoMovieMesh,
  rest: readonly IAutoMovieResolvedBone[],
  helpers?: readonly IAutoMovieHelperBone[],
  jointAxes?: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>,
): (
  posed: readonly IAutoMovieResolvedBone[],
  out: Float64Array,
  morphWeights?: readonly (number | undefined)[],
  helperPoses?: readonly IAutoMovieHelperPose[],
  subset?: Int32Array,
) => Float64Array {
  const skin: IAutoMovieMeshSkin | null = mesh.skin;
  if (skin === null)
    throw new Error("skinAutoMovieMesh needs a mesh with a skin");
  const transforms: (
    posed: readonly IAutoMovieResolvedBone[],
    helperLocals?: readonly Pick<
      IAutoMovieTransform,
      "translation" | "rotation" | "scale"
    >[],
  ) => readonly IJointTransform[] = prepareJointTransforms(
    skin.joints,
    rest,
    skin.rollHelpers,
    helpers,
  );
  const locals: (
    pose: { helpers?: IAutoMovieHelperPose[] },
    posed?: readonly IAutoMovieResolvedBone[],
  ) => readonly Pick<
    IAutoMovieTransform,
    "translation" | "rotation" | "scale"
  >[] = prepareHelperLocals(helpers ?? [], rest, jointAxes);
  const helperPose: { helpers?: IAutoMovieHelperPose[] } = {};
  const morphed: (
    morphWeights: readonly (number | undefined)[] | undefined,
  ) => Float64Array = prepareMorphedPositionsBuffer(mesh);
  const vertexCount: number = mesh.positions.length / 3;
  const boneIndices: Int32Array = Int32Array.from(skin.boneIndices);
  const weights: Float64Array = Float64Array.from(skin.weights);
  const dualQuaternion: boolean = skin.method === "dual-quaternion";
  const pivots: Int32Array = new Int32Array(dualQuaternion ? vertexCount : 0);
  if (dualQuaternion) {
    for (let v: number = 0; v < vertexCount; ++v) {
      const base: number = v * 4;
      let best: number = 0;
      let bestWeight: number = weights[base]!;
      for (let k: number = 1; k < 4; ++k) {
        const w: number = weights[base + k]!;
        if (w > bestWeight) {
          bestWeight = w;
          best = k;
        }
      }
      pivots[v] = boneIndices[base + best]!;
    }
  }

  return (
    posed: readonly IAutoMovieResolvedBone[],
    out: Float64Array,
    morphWeights?: readonly (number | undefined)[],
    helperPoses?: readonly IAutoMovieHelperPose[],
    subset?: Int32Array,
  ): Float64Array => {
    if (out.length < vertexCount * 3)
      throw new RangeError(
        `prepareSkinMeshInto output buffer needs ${vertexCount * 3} entries, got ${out.length}`,
      );
    helperPose.helpers = helperPoses as IAutoMovieHelperPose[] | undefined;
    const joints: readonly IJointTransform[] = transforms(
      posed,
      locals(helperPose, posed),
    );
    const positions: Float64Array = morphed(morphWeights);
    const count: number = subset?.length ?? vertexCount;
    if (!dualQuaternion) {
      for (let i: number = 0; i < count; ++i) {
        const v: number = subset?.[i] ?? i;
        const pOff: number = v * 3;
        const px: number = positions[pOff]!;
        const py: number = positions[pOff + 1]!;
        const pz: number = positions[pOff + 2]!;
        const wOff: number = v * 4;
        let ox: number = 0;
        let oy: number = 0;
        let oz: number = 0;
        let total: number = 0;
        for (let k: number = 0; k < 4; ++k) {
          const w: number = weights[wOff + k]!;
          if (w === 0) continue;
          const joint: IJointTransform = joints[boneIndices[wOff + k]!]!;
          const q: IAutoMovieQuaternion = joint.rotation;
          let sx: number = px;
          let sy: number = py;
          let sz: number = pz;
          if (joint.scaled) {
            const m: Float64Array = joint.stretch;
            sx = m[0]! * px + m[1]! * py + m[2]! * pz + joint.offset.x;
            sy = m[3]! * px + m[4]! * py + m[5]! * pz + joint.offset.y;
            sz = m[6]! * px + m[7]! * py + m[8]! * pz + joint.offset.z;
          }
          // Rotate point by unit quaternion q: p + 2 q_v x (q_v x p + q_w p)
          const tx: number = 2 * (q.y * sz - q.z * sy);
          const ty: number = 2 * (q.z * sx - q.x * sz);
          const tz: number = 2 * (q.x * sy - q.y * sx);
          const rx: number = sx + q.w * tx + (q.y * tz - q.z * ty);
          const ry: number = sy + q.w * ty + (q.z * tx - q.x * tz);
          const rz: number = sz + q.w * tz + (q.x * ty - q.y * tx);
          ox += w * (rx + joint.translation.x);
          oy += w * (ry + joint.translation.y);
          oz += w * (rz + joint.translation.z);
          total += w;
        }
        const inv: number = 1 / total;
        out[pOff] = ox * inv;
        out[pOff + 1] = oy * inv;
        out[pOff + 2] = oz * inv;
      }
      return out;
    }

    let scaling: boolean = false;
    for (const joint of joints) scaling ||= joint.scaled;
    for (let i: number = 0; i < count; ++i) {
      const v: number = subset?.[i] ?? i;
      const pOff: number = v * 3;
      let px: number = positions[pOff]!;
      let py: number = positions[pOff + 1]!;
      let pz: number = positions[pOff + 2]!;
      const wOff: number = v * 4;
      // The scale phase: the weighted mean of the influences' scaled points.
      let total: number = 0;
      let ex: number = 0;
      let ey: number = 0;
      let ez: number = 0;
      let stretched: boolean = false;
      for (let k: number = 0; scaling && k < 4; ++k) {
        const w: number = weights[wOff + k]!;
        if (w === 0) continue;
        total += w;
        const joint: IJointTransform = joints[boneIndices[wOff + k]!]!;
        if (!joint.scaled) continue;
        const m: Float64Array = joint.stretch;
        ex += w * (m[0]! * px + m[1]! * py + m[2]! * pz + joint.offset.x - px);
        ey += w * (m[3]! * px + m[4]! * py + m[5]! * pz + joint.offset.y - py);
        ez += w * (m[6]! * px + m[7]! * py + m[8]! * pz + joint.offset.z - pz);
        stretched = true;
      }
      if (stretched) {
        px += ex / total;
        py += ey / total;
        pz += ez / total;
      }
      const ref: IAutoMovieQuaternion = joints[pivots[v]!]!.rotation;
      let r0: number = 0;
      let r1: number = 0;
      let r2: number = 0;
      let r3: number = 0;
      let d0: number = 0;
      let d1: number = 0;
      let d2: number = 0;
      let d3: number = 0;
      for (let k: number = 0; k < 4; ++k) {
        const w: number = weights[wOff + k]!;
        if (w === 0) continue;
        const joint: IJointTransform = joints[boneIndices[wOff + k]!]!;
        const q: IAutoMovieQuaternion = joint.rotation;
        const d: IAutoMovieQuaternion = joint.dual;
        const aligned: number =
          q.x * ref.x + q.y * ref.y + q.z * ref.z + q.w * ref.w < 0 ? -w : w;
        r0 += aligned * q.x;
        r1 += aligned * q.y;
        r2 += aligned * q.z;
        r3 += aligned * q.w;
        d0 += aligned * d.x;
        d1 += aligned * d.y;
        d2 += aligned * d.z;
        d3 += aligned * d.w;
      }
      const invLen: number = 1 / Math.hypot(r0, r1, r2, r3);
      const rx: number = r0 * invLen;
      const ry: number = r1 * invLen;
      const rz: number = r2 * invLen;
      const rw: number = r3 * invLen;
      const dx: number = d0 * invLen;
      const dy: number = d1 * invLen;
      const dz: number = d2 * invLen;
      const dw: number = d3 * invLen;
      const tx: number = 2 * (ry * pz - rz * py);
      const ty: number = 2 * (rz * px - rx * pz);
      const tz: number = 2 * (rx * py - ry * px);
      const rotX: number = px + rw * tx + (ry * tz - rz * ty);
      const rotY: number = py + rw * ty + (rz * tx - rx * tz);
      const rotZ: number = pz + rw * tz + (rx * ty - ry * tx);
      out[pOff] = rotX + 2 * (rw * dx - dw * rx + (ry * dz - rz * dy));
      out[pOff + 1] = rotY + 2 * (rw * dy - dw * ry + (rz * dx - rx * dz));
      out[pOff + 2] = rotZ + 2 * (rw * dz - dw * rz + (rx * dy - ry * dx));
    }
    return out;
  };
}
