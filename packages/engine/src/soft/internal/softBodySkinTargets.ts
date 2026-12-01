import {
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSoftSkin,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineBoneIndex } from "../../kinematics/AutoMovieEngineBoneIndex";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";

/*
 * Prepare a skin's positions: every skinned particle skinned to one step's
 * bones, with its surface normal, both in skin order, three coordinates each.
 *
 * Ported from Jolt Physics (MIT), `SoftBodyMotionProperties::SkinVertices`.
 * The skinned position is the linear blend sum_j w_j (q_j o_j + t_j) of the
 * bind offsets `softBodySkinOffsets` gives, with the step's bone frames (t_j,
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
export function prepareSoftBodySkinTargets(
  columns: number,
  rows: number,
  skin: IAutoMovieSoftSkin,
  slot: Int32Array<ArrayBufferLike>,
): (
  offsets: readonly number[],
) => (bones: IAutoMovieResolvedBones) => prepareSoftBodySkinTargets.IResult {
  // Each skinned particle's lattice triangles whose three particles are all
  // skinned, by their skin indices.
  const faces: (readonly [number, number, number])[][] = skin.particles.map(
    (
      entry: IAutoMovieSoftSkin.IParticle,
    ): (readonly [number, number, number])[] => {
      const column: number = entry.particle % columns;
      const row: number = (entry.particle - column) / columns;
      const around: (readonly [number, number, number])[] = [];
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
            around.push([sa, sb, sd]);
          }
        }
      return around;
    },
  );
  return (
    offsets: readonly number[],
  ): ((
    bones: IAutoMovieResolvedBones,
  ) => prepareSoftBodySkinTargets.IResult) => {
    const counts: number[] = skin.particles.map(
      (entry: IAutoMovieSoftSkin.IParticle): number => entry.weights.length,
    );
    const weights: IWeight[][] = skin.particles.map(
      (entry: IAutoMovieSoftSkin.IParticle, index: number): IWeight[] => {
        const first: number = counts
          .slice(0, index)
          .reduce((sum: number, count: number): number => sum + count, 0);
        return entry.weights.map(
          (weight: IAutoMovieSoftSkin.IWeight, w: number): IWeight => ({
            bone: AutoMovieEngineBoneIndex[weight.bone],
            weight: weight.weight,
            offset: {
              x: offsets[(first + w) * 3]!,
              y: offsets[(first + w) * 3 + 1]!,
              z: offsets[(first + w) * 3 + 2]!,
            },
          }),
        );
      },
    );
    return (
      bones: IAutoMovieResolvedBones,
    ): prepareSoftBodySkinTargets.IResult => {
      const target: Float64Array<ArrayBuffer> = new Float64Array(
        weights.length * 3,
      );
      const normal: Float64Array<ArrayBuffer> = new Float64Array(
        target.length,
      );
      for (const [index, blend] of weights.entries()) {
        let x: number = 0;
        let y: number = 0;
        let z: number = 0;
        for (const weight of blend) {
          const bone: IAutoMovieResolvedBone = bones[weight.bone]!;
          const moved: IAutoMovieVector3 =
            AutoMovieEngineQuaternion.rotateVector(
              bone.worldRotation,
              weight.offset,
            );
          x += weight.weight * (moved.x + bone.worldPosition.x);
          y += weight.weight * (moved.y + bone.worldPosition.y);
          z += weight.weight * (moved.z + bone.worldPosition.z);
        }
        target[index * 3] = x;
        target[index * 3 + 1] = y;
        target[index * 3 + 2] = z;
      }

      for (const [index, around] of faces.entries()) {
        let x: number = 0;
        let y: number = 0;
        let z: number = 0;
        for (const [sa, sb, sd] of around) {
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
        const length: number = Math.sqrt(x * x + y * y + z * z);
        normal[index * 3] = length === 0 ? 0 : x / length;
        normal[index * 3 + 1] = length === 0 ? 0 : y / length;
        normal[index * 3 + 2] = length === 0 ? 0 : z / length;
      }
      return { target, normal };
    };
  };
}

/*
 * Companion types of prepareSoftBodySkinTargets.
 */
export namespace prepareSoftBodySkinTargets {
  /*
   * One step's skinned positions and normals.
   */
  export interface IResult {
    /*
     * Each skinned particle's position, in skin order, metres.
     */
    target: Float64Array<ArrayBufferLike>;

    /*
     * Each skinned particle's unit surface normal, in skin order; zero without
     * one.
     */
    normal: Float64Array<ArrayBufferLike>;
  }
}

/*
 * One weight of a skinned particle: its bone's index, its share of the blend
 * and the particle's offset in the bone's frame at the bind, metres.
 */
interface IWeight {
  bone: number;
  weight: number;
  offset: IAutoMovieVector3;
}
