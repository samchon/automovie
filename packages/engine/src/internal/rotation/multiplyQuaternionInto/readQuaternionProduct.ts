import type { IAutoMovieQuaternion } from "@automovie/interface";

/*
 * Fixed support metadata for actual OnBasis private inner/outer products.
 */
/**
 * Read all four completed raw Hamilton components without an output record.
 */
export function readQuaternionProduct<Result, Context>(
  a: IAutoMovieQuaternion,
  b: IAutoMovieQuaternion,
  visit: (
    x: number,
    y: number,
    z: number,
    w: number,
    context: Context,
  ) => Result,
  context: Context,
): Result {
  const x: number = a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y;
  const y: number = a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x;
  const z: number = a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w;
  const w: number = a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z;
  return visit(x, y, z, w, context);
}
