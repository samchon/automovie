import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanBrowSupport } from "./IHumanBrowSupport";

/**
 * Carry strips on the skin as it moves.
 *
 * Ported from `BrowBinding.sample` and its use in `bind_brows` of CharBaby's
 * blender/brow_attachment.py at 047e164d (MIT, Copyright (c) 2026 charbaby
 * contributors): a vertex moves with its supporting triangle by fixed
 * barycentric weights and keeps its rest offset. An expression therefore never
 * turns the offset, which is what the lift of `clearHumanBrowStrips` relies on.
 * The head's own turn, which the source leaves to skinning, turns every offset.
 *
 * @param support Rest skin under each vertex.
 * @param posed Skin to stand on.
 * @param out Three coordinates per vertex.
 * @param turn Rotation of the head from rest.
 */
export function placeHumanBrowStrips(
  support: IHumanBrowSupport,
  posed: ArrayLike<number>,
  out: Float32Array | Float64Array,
  turn: IAutoMovieQuaternion = IDENTITY,
): void {
  const { corners, weights, offsets }: IHumanBrowSupport = support;
  const rx: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(turn, AXIS_X);
  const ry: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(turn, AXIS_Y);
  const rz: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(turn, AXIS_Z);
  const xx: number = rx.x;
  const xy: number = rx.y;
  const xz: number = rx.z;
  const yx: number = ry.x;
  const yy: number = ry.y;
  const yz: number = ry.z;
  const zx: number = rz.x;
  const zy: number = rz.y;
  const zz: number = rz.z;
  for (let i: number = 0; i < offsets.length; i += 3) {
    const c0: number = 3 * corners[i]!;
    const c1: number = 3 * corners[i + 1]!;
    const c2: number = 3 * corners[i + 2]!;
    const w0: number = weights[i]!;
    const w1: number = weights[i + 1]!;
    const w2: number = weights[i + 2]!;
    const o0: number = offsets[i]!;
    const o1: number = offsets[i + 1]!;
    const o2: number = offsets[i + 2]!;
    out[i] = w0 * posed[c0]! + w1 * posed[c1]! + w2 * posed[c2]! + o0 * xx + o1 * yx + o2 * zx;
    out[i + 1] = w0 * posed[c0 + 1]! + w1 * posed[c1 + 1]! + w2 * posed[c2 + 1]! + o0 * xy + o1 * yy + o2 * zy;
    out[i + 2] = w0 * posed[c0 + 2]! + w1 * posed[c1 + 2]! + w2 * posed[c2 + 2]! + o0 * xz + o1 * yz + o2 * zz;
  }
}

const AXIS_X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const AXIS_Y: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const AXIS_Z: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
