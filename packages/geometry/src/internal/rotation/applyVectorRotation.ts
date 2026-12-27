import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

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
  const tx: number = 2 * (q.y * v.z - q.z * v.y);
  const ty: number = 2 * (q.z * v.x - q.x * v.z);
  const tz: number = 2 * (q.x * v.y - q.y * v.x);
  const x: number = v.x + q.w * tx + (q.y * tz - q.z * ty);
  const y: number = v.y + q.w * ty + (q.z * tx - q.x * tz);
  const z: number = v.z + q.w * tz + (q.x * ty - q.y * tx);
  if (recover === undefined) return read(x, y, z, context);
  const finiteX: boolean = Math.abs(x) < Infinity;
  const finiteY: boolean = Math.abs(y) < Infinity;
  const finiteZ: boolean = Math.abs(z) < Infinity;
  if (!(finiteX && finiteY && finiteZ)) {
    const recovered: IAutoMovieVector3 | null = recover(q, v);
    if (recovered !== null)
      return read(
        finiteX ? x : recovered.x,
        finiteY ? y : recovered.y,
        finiteZ ? z : recovered.z,
        context,
      );
  }
  return read(x, y, z, context);
}
