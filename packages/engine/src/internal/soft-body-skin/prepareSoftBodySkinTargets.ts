import {
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSoftSkin,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineBoneIndex } from "../../kinematics/AutoMovieEngineBoneIndex";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import type { ISoftBodySkinTargets } from "./ISoftBodySkinTargets";

/**
 * Prepare a skin's positions: every skinned particle skinned to one step's
 * bones, with a surface normal where a back stop needs one.
 *
 * Ported from Jolt Physics (MIT), `SoftBodyMotionProperties::SkinVertices`.
 * The skinned position is the linear blend sum_j w_j (q_j o_j + t_j) of the
 * bind offsets `softBodySkinOffsets` gives, with the step's bone frames (t_j,
 * q_j). The normal is the normalized sum of the unit normals of the lattice
 * triangles around the particle whose three particles are all skinned,
 * evaluated at their skinned positions, or zero when none is or the sum
 * vanishes. Collect the face incidences during preparation, as in Jolt's
 * `CalculateSkinnedConstraintNormals`. Evaluate each face once per step and
 * accumulate its unit normal in row-major cell order, the cell's
 * `(c, r), (c + 1, r), (c + 1, r + 1)` triangle before its
 * `(c, r), (c + 1, r + 1), (c, r + 1)` one, both wound so that their normal is
 * the column direction crossed with the row direction. `slot` maps each
 * particle to its skin index, or -1 for an unskinned particle.
 */
export function prepareSoftBodySkinTargets(
  columns: number,
  rows: number,
  skin: IAutoMovieSoftSkin,
  slot: Int32Array<ArrayBufferLike>,
  normalSlots: readonly number[],
): (
  offsets: readonly number[],
) => (bones: IAutoMovieResolvedBones) => ISoftBodySkinTargets {
  const faces: readonly IFace[] | undefined =
    normalSlots.length === 0
      ? undefined
      : prepareDemandedSkinFaces(columns, rows, skin, slot, normalSlots);
  let weightAt = 0;
  const particles = skin.particles.map(
    (entry, index) => {
      const weights = entry.weights.map((weight) => {
        const at = weightAt * 3;
        ++weightAt;
        return {
          at,
          bone: AutoMovieEngineBoneIndex[weight.bone],
          weight: weight.weight,
        };
      });
      return { at: index * 3, weights };
    },
  );
  return (
    offsets: readonly number[],
  ): ((
    bones: IAutoMovieResolvedBones,
  ) => ISoftBodySkinTargets) => {
    const bound = particles.map(({ at, weights }) => ({
      at,
      blend: weights.map(
        ({ at, bone, weight }): IWeight => ({
          bone,
          weight,
          offset: {
            x: offsets[at]!,
            y: offsets[at + 1]!,
            z: offsets[at + 2]!,
          },
        }),
      ),
    }));
    const components = bound.length * 3;
    return (
      bones: IAutoMovieResolvedBones,
    ): ISoftBodySkinTargets => {
      const target: Float64Array<ArrayBuffer> = new Float64Array(components);
      for (const { at, blend } of bound) {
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
        target[at] = x;
        target[at + 1] = y;
        target[at + 2] = z;
      }

      if (faces === undefined) return { target, normal: undefined };
      const normal: Float64Array<ArrayBuffer> = new Float64Array(components);
      for (const { corners: [sa, sb, sd], normalPlaces } of faces) {
        const ux: number = target[sb] - target[sa];
        const uy: number = target[sb + 1] - target[sa + 1];
        const uz: number = target[sb + 2] - target[sa + 2];
        const vx: number = target[sd] - target[sa];
        const vy: number = target[sd + 1] - target[sa + 1];
        const vz: number = target[sd + 2] - target[sa + 2];
        const nx: number = uy * vz - uz * vy;
        const ny: number = uz * vx - ux * vz;
        const nz: number = ux * vy - uy * vx;
        const length: number = Math.sqrt(nx * nx + ny * ny + nz * nz);
        if (length === 0) continue;
        const x: number = nx / length;
        const y: number = ny / length;
        const z: number = nz / length;
        for (const at of normalPlaces) {
          normal[at] += x;
          normal[at + 1] += y;
          normal[at + 2] += z;
        }
      }
      for (const index of normalSlots) {
        const at: number = index * 3;
        const x: number = normal[at];
        const y: number = normal[at + 1];
        const z: number = normal[at + 2];
        const length: number = Math.sqrt(x * x + y * y + z * z);
        normal[at] = length === 0 ? 0 : x / length;
        normal[at + 1] = length === 0 ? 0 : y / length;
        normal[at + 2] = length === 0 ? 0 : z / length;
      }
      return { target, normal };
    };
  };
}

/** Gather fully skinned faces incident to a demanded normal. */
function prepareDemandedSkinFaces(
  columns: number,
  rows: number,
  skin: IAutoMovieSoftSkin,
  slot: Int32Array<ArrayBufferLike>,
  normalSlots: readonly number[],
): IFace[] {
  const facesByOrder: Map<number, IFace> = new Map();
  for (const index of normalSlots) {
    const particle: number = skin.particles[index]!.particle;
    const column: number = particle % columns;
    const row: number = (particle - column) / columns;
    for (let r: number = row - 1; r <= row; ++r)
      for (let c: number = column - 1; c <= column; ++c) {
        if (r < 0 || c < 0 || r + 1 >= rows || c + 1 >= columns) continue;
        const p: number = r * columns + c;
        const triangles: readonly (readonly [number, number, number])[] = [
          [p, p + 1, p + columns + 1],
          [p, p + columns + 1, p + columns],
        ];
        for (const [side, [a, b, d]] of triangles.entries()) {
          if (a !== particle && b !== particle && d !== particle) continue;
          const sa: number = slot[a];
          const sb: number = slot[b];
          const sd: number = slot[d];
          if (sa < 0 || sb < 0 || sd < 0) continue;
          const order: number = p * 2 + side;
          let face: IFace | undefined = facesByOrder.get(order);
          if (face === undefined) {
            face = {
              order,
              corners: [sa * 3, sb * 3, sd * 3],
              normalPlaces: [],
            };
            facesByOrder.set(order, face);
          }
          face.normalPlaces.push(index * 3);
        }
      }
  }
  return [...facesByOrder.values()].sort(
    (left: IFace, right: IFace): number => left.order - right.order,
  );
}


/**
 * One weight of a skinned particle: its bone's index, its share of the blend
 * and the particle's offset in the bone's frame at the bind, metres.
 */
interface IWeight {
  bone: number;
  weight: number;
  offset: IAutoMovieVector3;
}

/** One lattice face in winding order and the normals it contributes to. */
interface IFace {
  order: number;
  corners: readonly [number, number, number];
  normalPlaces: number[];
}
