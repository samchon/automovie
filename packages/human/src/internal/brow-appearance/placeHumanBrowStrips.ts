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
  const [x, y, z]: IAutoMovieVector3[] = [
    { x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 },
  ].map((axis: IAutoMovieVector3): IAutoMovieVector3 =>
    AutoMovieGeometryQuaternion.rotateVector(turn, axis));
  for (let i: number = 0; i < offsets.length; i += 3)
    KEYS.forEach((key: "x" | "y" | "z", k: number): void => {
      out[i + k] =
        weights[i]! * posed[3 * corners[i]! + k]! +
        weights[i + 1]! * posed[3 * corners[i + 1]! + k]! +
        weights[i + 2]! * posed[3 * corners[i + 2]! + k]! +
        offsets[i]! * x![key] + offsets[i + 1]! * y![key] + offsets[i + 2]! * z![key];
    });
}

const KEYS: readonly ("x" | "y" | "z")[] = ["x", "y", "z"];

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
