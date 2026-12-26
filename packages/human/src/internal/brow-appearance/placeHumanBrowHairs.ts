import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanBrowDraw } from "./IHumanBrowDraw";
import type { IHumanBrowSupport } from "./IHumanBrowSupport";

/**
 * Carry the hairs of a brow on the skin as it moves.
 *
 * A vertex moves with its supporting triangle by fixed barycentric weights and
 * keeps its rest offset, which the head's own turn turns. A hair takes the light of the skin it lies on, so its normal is that
 * of the triangle.
 *
 * @reference [charbaby](https://github.com/directed-games/charbaby): the sampling of a bound
 *   brow, ported. It leaves the head's turn to skinning
 *
 * @param support Rest skin under each vertex.
 * @param posed Skin to stand on.
 * @param out Buffers to fill.
 * @param turn Rotation of the head from rest.
 */
export function placeHumanBrowHairs(
  support: IHumanBrowSupport,
  posed: ArrayLike<number>,
  out: IHumanBrowDraw,
  turn: IAutoMovieQuaternion = IDENTITY,
): void {
  const { corners, weights, offsets }: IHumanBrowSupport = support;
  const { positions, normals }: IHumanBrowDraw = out;
  const forward: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    turn,
    { x: 1, y: 0, z: 0 },
  );
  for (let i: number = 0; i < corners.length; i += 3) {
    const a: number = 3 * corners[i]!;
    const b: number = 3 * corners[i + 1]!;
    const c: number = 3 * corners[i + 2]!;
    const wa: number = weights[i]!;
    const wb: number = weights[i + 1]!;
    const wc: number = weights[i + 2]!;
    const stand: number = offsets[i]!;
    positions[i] =
      wa * posed[a]! + wb * posed[b]! + wc * posed[c]! + stand * forward.x;
    positions[i +
      1] =
      wa * posed[a +
      1]! + wb * posed[b +
      1]! + wc * posed[c +
      1]! + stand * forward.y;
    positions[i +
      2] =
      wa * posed[a +
      2]! + wb * posed[b +
      2]! + wc * posed[c +
      2]! + stand * forward.z;
    const ux: number = posed[b]! - posed[a]!;
    const uy: number = posed[b + 1]! - posed[a + 1]!;
    const uz: number = posed[b + 2]! - posed[a + 2]!;
    const vx: number = posed[c]! - posed[a]!;
    const vy: number = posed[c + 1]! - posed[a + 1]!;
    const vz: number = posed[c + 2]! - posed[a + 2]!;
    const nx: number = uy * vz - uz * vy;
    const ny: number = uz * vx - ux * vz;
    const nz: number = ux * vy - uy * vx;
    // A collapsed triangle has no normal.
    const size: number = (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1) *
      (Math.sign(nx * forward.x + ny * forward.y + nz * forward.z) || 1);
    normals[i] = nx / size;
    normals[i + 1] = ny / size;
    normals[i + 2] = nz / size;
  }
}

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
