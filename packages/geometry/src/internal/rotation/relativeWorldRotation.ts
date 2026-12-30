import type { IAutoMovieQuaternion } from "@automovie/interface";

import { create } from "./quaternion/create";
import { readNormalizedQuaternionScalars } from "./readNormalizedQuaternionScalars";
import { readQuaternionProduct } from "./readQuaternionProduct";

/** Normalize left times inverse(right) without storing the intermediate rotations. */
export function relativeWorldRotation(
  left: IAutoMovieQuaternion,
  right: IAutoMovieQuaternion,
): IAutoMovieQuaternion {
  return readNormalizedQuaternionScalars(
    -right.x, -right.y, -right.z, right.w,
    compose, left,
  );
}

function compose(
  x: number, y: number, z: number, w: number,
  left: IAutoMovieQuaternion,
): IAutoMovieQuaternion {
  return readQuaternionProduct(
    left.x, left.y, left.z, left.w,
    x, y, z, w,
    normalizeProduct,
  );
}

function normalizeProduct(
  x: number, y: number, z: number, w: number,
): IAutoMovieQuaternion {
  return readNormalizedQuaternionScalars(x, y, z, w, create, undefined);
}
