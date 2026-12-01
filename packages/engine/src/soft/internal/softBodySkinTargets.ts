import {
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSoftSkin,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineBoneIndex } from "../../kinematics/AutoMovieEngineBoneIndex";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";

/*
 * Skin every skinned particle to one step's bones and find its surface normal,
 * writing both in skin order, three coordinates each.
 *
 * Ported from Jolt Physics (MIT), `SoftBodyMotionProperties::SkinVertices`.
 * The skinned position is the linear blend sum_j w_j (q_j o_j + t_j) of the
 * bind offsets `softBodySkinOffsets` wrote, with the step's bone frames (t_j,
 * q_j). The normal is the normalized sum of the unit normals of the lattice
 * triangles around the particle whose three particles are all skinned,
 * evaluated at their skinned positions, or zero when none is or the sum
 * vanishes. Jolt collects those faces once
 * (`CalculateSkinnedConstraintNormals`) and sums them in face-index order;
 * here the up to eight triangles of the four cells around the particle are
 * visited in the same order, row-major
 * cells, the cell's `(c, r), (c + 1, r), (c + 1, r + 1)` triangle before its
 * `(c, r), (c + 1, r + 1), (c, r + 1)` one, both wound so that their normal is
 * the column direction crossed with the row direction. `slot` maps each
 * particle to its skin index, or -1 for an unskinned particle.
 */
export function softBodySkinTargets(
  columns: number,
  rows: number,
  skin: IAutoMovieSoftSkin,
  slot: Int32Array<ArrayBufferLike>,
  offsets: Float64Array<ArrayBufferLike>,
  bones: IAutoMovieResolvedBones,
  target: Float64Array<ArrayBufferLike>,
  normal: Float64Array<ArrayBufferLike>,
): void {
  let at: number = 0;
  for (let index: number = 0; index < skin.particles.length; ++index) {
    const entry: IAutoMovieSoftSkin.IParticle = skin.particles[index]!;
    let x: number = 0;
    let y: number = 0;
    let z: number = 0;
    for (const weight of entry.weights) {
      const bone: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex[weight.bone]]!;
      const moved: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        bone.worldRotation,
        { x: offsets[at], y: offsets[at + 1], z: offsets[at + 2] },
      );
      at += 3;
      x += weight.weight * (moved.x + bone.worldPosition.x);
      y += weight.weight * (moved.y + bone.worldPosition.y);
      z += weight.weight * (moved.z + bone.worldPosition.z);
    }
    target[index * 3] = x;
    target[index * 3 + 1] = y;
    target[index * 3 + 2] = z;
  }

  for (let index: number = 0; index < skin.particles.length; ++index) {
    const entry: IAutoMovieSoftSkin.IParticle = skin.particles[index]!;
    const column: number = entry.particle % columns;
    const row: number = (entry.particle - column) / columns;
    let x: number = 0;
    let y: number = 0;
    let z: number = 0;
    for (let r: number = row - 1; r <= row; ++r)
      for (let c: number = column - 1; c <= column; ++c) {
        if (r < 0 || c < 0 || r + 1 >= rows || c + 1 >= columns) continue;
        const p: number = r * columns + c;
        const triangles: readonly (readonly [number, number, number])[] = [
          [p, p + 1, p + columns + 1],
          [p, p + columns + 1, p + columns],
        ];
        for (const [a, b, d] of triangles) {
          if (
            a !== entry.particle &&
            b !== entry.particle &&
            d !== entry.particle
          )
            continue;
          const sa: number = slot[a];
          const sb: number = slot[b];
          const sd: number = slot[d];
          if (sa < 0 || sb < 0 || sd < 0) continue;
          const ux: number = target[sb * 3] - target[sa * 3];
          const uy: number = target[sb * 3 + 1] - target[sa * 3 + 1];
          const uz: number = target[sb * 3 + 2] - target[sa * 3 + 2];
          const vx: number = target[sd * 3] - target[sa * 3];
          const vy: number = target[sd * 3 + 1] - target[sa * 3 + 1];
          const vz: number = target[sd * 3 + 2] - target[sa * 3 + 2];
          const nx: number = uy * vz - uz * vy;
          const ny: number = uz * vx - ux * vz;
          const nz: number = ux * vy - uy * vx;
          const length: number = Math.sqrt(nx * nx + ny * ny + nz * nz);
          if (length === 0) continue;
          x += nx / length;
          y += ny / length;
          z += nz / length;
        }
      }
    const length: number = Math.sqrt(x * x + y * y + z * z);
    normal[index * 3] = length === 0 ? 0 : x / length;
    normal[index * 3 + 1] = length === 0 ? 0 : y / length;
    normal[index * 3 + 2] = length === 0 ? 0 : z / length;
  }
}
