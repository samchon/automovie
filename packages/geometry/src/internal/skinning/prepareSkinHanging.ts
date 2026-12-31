import type {
  IAutoMovieMesh,
  IAutoMovieMeshSkin,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { prepareNearestSurfacePoint } from "../mesh-nearest/prepareNearestSurfacePoint";
import { triangleIndicesOf } from "../mesh-topology/triangleIndicesOf";
import type { IHungMesh } from "./IHungMesh";
import type { IJointTransform } from "./IJointTransform";
import type { ISkinStance } from "./ISkinStance";
import { prepareJointTransforms } from "./prepareJointTransforms";
import { prepareSkinJacobians } from "./prepareSkinJacobians";
import { restoreSkinOffset } from "./restoreSkinOffset";

/**
 * Prepare to hang rigid meshes on a skin, so that they follow its joints.
 *
 * Each vertex takes the weights of the place of the skin that is nearest to it, and keeps its way
 * from there. The blend of the joints then turns that way with the skin. The place is carried by its
 * own weights, while the drawn face lies between corners that each take theirs. So the two part by
 * at most the farthest that a corner of the face goes when it takes the weights of the place
 * instead of its own. That is nothing where the corners have the same weights.
 *
 * What the skin itself adds to its blend, such as its targets, its correctives and its contact, does
 * not reach what hangs on it. The gap to the drawn skin is off by at most the distance that these
 * move the skin beneath.
 *
 * `restoreSkinOffset` limits the way back from a stance. Where a linear blend has all but collapsed,
 * the mesh therefore stands nearer to the skin in the stance than it lay, and `short` says by how much.
 *
 * @param skin The skin at rest. It has faces.
 * @param stance How the skin stands while the meshes lie on it. Absent: at rest.
 * @returns A copy of a mesh at rest with its weights. With `anchor` the whole mesh hangs on the
 *   place that is nearest to that point, so it moves as one piece where the skin blends rigidly.
 */
export function prepareSkinHanging(
  skin: IAutoMovieMesh,
  stance?: ISkinStance,
): (mesh: IAutoMovieMesh, anchor?: IAutoMovieVector3) => IHungMesh {
  const { influences: stride = 4, joints, boneIndices, weights, binds, method }: IAutoMovieMeshSkin = skin.skin!;
  const indices: ArrayLike<number> = triangleIndicesOf(skin, "skin");
  const nearest: ReturnType<typeof prepareNearestSurfacePoint> =
    prepareNearestSurfacePoint(stance?.positions ?? skin.positions, indices);

  return (mesh, anchor) => {
    const count: number = mesh.positions.length / 3;
    const positions: number[] = Array.from(mesh.positions);
    const palette = new Array<number>(stride * count).fill(0);
    const blend = new Array<number>(stride * count).fill(0);
    let width = stride;
    let end = 0;
    let starts: Uint32Array | undefined;
    const hung: IAutoMovieMeshSkin = {
      joints: [...joints],
      boneIndices: palette,
      weights: blend,
      ...(binds && { binds: structuredClone(binds) }),
      ...(method && { method }),
    };
    // Only a mesh authored in a pose needs to be carried back to rest.
    const homes = new Float64Array(stance ? 3 * count : 0);
    const ways = new Float64Array(stance ? 3 * count : 0);
    const fixed = anchor && count ? nearest([anchor.x, anchor.y, anchor.z]) : undefined;
    for (let vertex = 0; vertex < count; ++vertex) {
      const at = 3 * vertex;
      const hit = (fixed ?? nearest([positions[at]!, positions[at + 1]!, positions[at + 2]!]))!;
      if (stance)
        for (let axis = 0; axis < 3; ++axis)
          ways[at + axis] = positions[at + axis]! - hit.point[axis]!;
      if (fixed && vertex > 0) {
        palette.copyWithin(width * vertex, 0, width);
        blend.copyWithin(width * vertex, 0, width);
        if (stance) homes.copyWithin(at, 0, 3);
        continue;
      }
      const { triangle, weights: shares } = hit;
      const carried = new Map<number, number>();
      for (let corner = 0; corner < 3; ++corner) {
        const row = indices[3 * triangle + corner]!;
        const share = shares[corner]!;
        if (stance)
          for (let axis = 0; axis < 3; ++axis)
            homes[at + axis]! += share * skin.positions[3 * row + axis]!;
        for (let slot = stride * row; slot < stride * (row + 1); ++slot) {
          const weight = share * weights[slot]!;
          if (weight > 0) {
            const joint = boneIndices[slot]!;
            carried.set(joint, (carried.get(joint) ?? 0) + weight);
          }
        }
      }
      // A triangle can name three disjoint palettes. Keep every joint and
      // record row boundaries only if the original stride is too small.
      const kept = [...carried].sort((a, b) => b[1] - a[1] || a[0] - b[0]);
      if (kept.length > width) {
        width = kept.length;
        if (fixed) {
          blend.length = count * width;
          palette.length = blend.length;
        } else starts ??= Uint32Array.from({ length: count }, (_, i) => i * stride);
      }
      if (starts) starts[vertex] = end;
      const whole = kept.reduce((sum, [, weight]) => sum + weight, 0);
      for (const [slot, [joint, weight]] of kept.entries()) {
        palette[end + slot] = joint;
        blend[end + slot] = weight / whole;
      }
      end += starts ? kept.length : stride;
    }
    hung.influences = width;
    if (starts) {
      // Work backwards so widening a row cannot overwrite unread rows.
      blend.length = count * width;
      palette.length = blend.length;
      for (let i = count - 1; i >= 0; --i) {
        const start = starts[i]!;
        const to = width * i;
        palette.copyWithin(to, start, end).fill(0, to + end - start, to + width);
        blend.copyWithin(to, start, end).fill(0, to + end - start, to + width);
        end = start;
      }
    }
    const normals: number[] | null = mesh.normals && Array.from(mesh.normals);
    let short: number = 0;
    if (stance && count > 0) {
      // A vertex carried solely by one joint (weight 1) follows that joint's
      // exact rigid transform in `prepareSkinBlend`. Invert it directly rather
      // than round-tripping through triangle barycentric homes and normal
      // equations so posed coordinates and exact zero rows reproduce cleanly.
      const singleJointOf = (vertex: number): number => {
        if (hung.binds) return -1;
        const base: number = width * vertex;
        if (blend[base] !== 1) return -1;
        for (let slot: number = 1; slot < width; ++slot)
          if (blend[base + slot] !== 0) return -1;
        return palette[base]!;
      };
      const fixedJoint: number = fixed ? singleJointOf(0) : -1;
      const blendedVertices: number[] = [];
      let hasSingle: boolean = false;
      if (fixed) {
        if (fixedJoint >= 0) hasSingle = true;
        else blendedVertices.push(0);
      } else {
        for (let vertex: number = 0; vertex < count; ++vertex) {
          if (singleJointOf(vertex) >= 0) hasSingle = true;
          else blendedVertices.push(vertex);
        }
      }
      const rigidMaps: Map<number, Float64Array> = new Map();
      let jointTransforms: readonly IJointTransform[] | undefined;
      const rigidMapOf = (jointIndex: number): Float64Array => {
        let map: Float64Array | undefined = rigidMaps.get(jointIndex);
        if (map !== undefined) return map;
        jointTransforms ??= prepareJointTransforms(hung.joints, stance.rest)(stance.bones);
        const joint: IJointTransform = jointTransforms[jointIndex]!;
        const q = joint.rotation;
        let rx: number = q.x;
        let ry: number = q.y;
        let rz: number = q.z;
        let rw: number = q.w;
        let tx: number;
        let ty: number;
        let tz: number;
        if (hung.method === "dual-quaternion") {
          const d = joint.dual;
          const size: number = hypotBinary64(rx, ry, rz, rw);
          const inv: number = 1 / size;
          const factor: number = 2 * inv * inv;
          tx = factor * (rw * d.x - d.w * rx + ry * d.z - rz * d.y);
          ty = factor * (rw * d.y - d.w * ry + rz * d.x - rx * d.z);
          tz = factor * (rw * d.z - d.w * rz + rx * d.y - ry * d.x);
          rx *= inv;
          ry *= inv;
          rz *= inv;
          rw *= inv;
        } else {
          tx = joint.translation.x;
          ty = joint.translation.y;
          tz = joint.translation.z;
        }
        const xx: number = rx * rx;
        const yy: number = ry * ry;
        const zz: number = rz * rz;
        const xy: number = rx * ry;
        const xz: number = rx * rz;
        const yz: number = ry * rz;
        const wx: number = rw * rx;
        const wy: number = rw * ry;
        const wz: number = rw * rz;
        map = Float64Array.of(
          1 - 2 * (yy + zz), 2 * (xy - wz), 2 * (xz + wy),
          2 * (xy + wz), 1 - 2 * (xx + zz), 2 * (yz - wx),
          2 * (xz - wy), 2 * (yz + wx), 1 - 2 * (xx + yy),
          tx, ty, tz,
        );
        rigidMaps.set(jointIndex, map);
        return map;
      };
      let turns: Float64Array | undefined;
      if (blendedVertices.length > 0) {
        // An anchor assigns the same influence row to every vertex.
        const source = fixed ? {
          ...mesh,
          positions: positions.slice(0, 3),
          skin: { ...hung, weights: blend.slice(0, width), boneIndices: palette.slice(0, width) },
        } : { ...mesh, positions, skin: hung };
        turns = prepareSkinJacobians(source, stance.rest)(
          stance.bones,
          Int32Array.from(blendedVertices),
          new Float64Array(9 * blendedVertices.length),
        );
      }
      let blendedSlot: number = 0;
      for (let vertex: number = 0; vertex < count; ++vertex) {
        const at: number = 3 * vertex;
        const jointIndex: number = hasSingle ? (fixed ? fixedJoint : singleJointOf(vertex)) : -1;
        if (jointIndex >= 0) {
          const m: Float64Array = rigidMapOf(jointIndex);
          const r0: number = m[0]!;
          const r1: number = m[1]!;
          const r2: number = m[2]!;
          const r3: number = m[3]!;
          const r4: number = m[4]!;
          const r5: number = m[5]!;
          const r6: number = m[6]!;
          const r7: number = m[7]!;
          const r8: number = m[8]!;
          const tx: number = m[9]!;
          const ty: number = m[10]!;
          const tz: number = m[11]!;
          const px: number = positions[at]!;
          const py: number = positions[at + 1]!;
          const pz: number = positions[at + 2]!;
          const dx: number = px - tx;
          const dy: number = py - ty;
          const dz: number = pz - tz;
          let lx: number = r0 * dx + r3 * dy + r6 * dz;
          let ly: number = r1 * dx + r4 * dy + r7 * dz;
          let lz: number = r2 * dx + r5 * dy + r8 * dz;
          // One residual refinement step cancels binary64 rounding in R^T (p - t).
          const ex: number = px - (r0 * lx + r1 * ly + r2 * lz + tx);
          const ey: number = py - (r3 * lx + r4 * ly + r5 * lz + ty);
          const ez: number = pz - (r6 * lx + r7 * ly + r8 * lz + tz);
          lx += r0 * ex + r3 * ey + r6 * ez;
          ly += r1 * ex + r4 * ey + r7 * ez;
          lz += r2 * ex + r5 * ey + r8 * ez;
          positions[at] = lx === 0 ? 0 : lx;
          positions[at + 1] = ly === 0 ? 0 : ly;
          positions[at + 2] = lz === 0 ? 0 : lz;
          if (!normals) continue;
          const nx: number = normals[at]!;
          const ny: number = normals[at + 1]!;
          const nz: number = normals[at + 2]!;
          const bx: number = r0 * nx + r3 * ny + r6 * nz;
          const by: number = r1 * nx + r4 * ny + r7 * nz;
          const bz: number = r2 * nx + r5 * ny + r8 * nz;
          const length: number = Math.sqrt(bx * bx + by * by + bz * bz);
          normals[at] = length > 0 ? bx / length : bx;
          normals[at + 1] = length > 0 ? by / length : by;
          normals[at + 2] = length > 0 ? bz / length : bz;
          continue;
        }
        const turnBase: number = fixed ? 0 : 9 * blendedSlot++;
        const turn: Float64Array = turns!.subarray(turnBase, turnBase + 9);
        short = Math.max(
          short,
          restoreSkinOffset(turn, 0, ways[at]!, ways[at + 1]!, ways[at + 2]!, homes, at),
        );
        for (let k: number = at; k < at + 3; ++k) positions[k] = homes[k]!;
        if (!normals) continue;
        // A normal at rest is what the transposed blend makes of the one in the pose.
        const [x, y, z] = normals.slice(
          3 * vertex,
          3 * vertex + 3,
        ) as [number, number, number];
        const back: readonly number[] = [0, 1, 2].map(
          (axis) => turn[axis]! * x + turn[axis + 3]! * y + turn[axis + 6]! * z,
        );
        const length: number = Math.sqrt(
          back.reduce((sum, one) => sum + one * one, 0),
        );
        for (let axis: number = 0; axis < 3; ++axis)
          normals[3 * vertex +
          axis] = length > 0 ? back[axis]! / length : back[axis]!;
      }
    }
    return { ...mesh, positions, normals, skin: hung, ...(short > 0 && { short }) };
  };
}
