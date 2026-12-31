import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readRotatedVectorScalars } from "./readRotatedVectorScalars";

/** Evaluate the rotation once. Split inputs already in range need no recovery. */
export function applyVectorRotation<Result, Context>(
  q: IAutoMovieQuaternion,
  v: IAutoMovieVector3,
  read: (x: number, y: number, z: number, context: Context) => Result,
  context: Context,
  recover?: (
    q: IAutoMovieQuaternion,
    v: IAutoMovieVector3,
  ) => IAutoMovieVector3 | null,
): Result {
  return readRotatedVectorScalars(
    q.x, q.y, q.z, q.w, v.x, v.y, v.z, read, context, recover,
  );
}
