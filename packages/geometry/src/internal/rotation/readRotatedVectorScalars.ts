import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Evaluate the rotation once. Split inputs already in range need no recovery. */
export function readRotatedVectorScalars<Result, Context>(
  qx: number, qy: number, qz: number, qw: number,
  vx: number, vy: number, vz: number,
  read: (x: number, y: number, z: number, context: Context) => Result,
  context: Context,
  recover?: (
    q: IAutoMovieQuaternion,
    v: IAutoMovieVector3,
  ) => IAutoMovieVector3 | null,
): Result {
  const tx: number = 2 * (qy * vz - qz * vy);
  const ty: number = 2 * (qz * vx - qx * vz);
  const tz: number = 2 * (qx * vy - qy * vx);
  const x: number = vx + qw * tx + (qy * tz - qz * ty);
  const y: number = vy + qw * ty + (qz * tx - qx * tz);
  const z: number = vz + qw * tz + (qx * ty - qy * tx);
  if (recover === undefined) return read(x, y, z, context);
  const finiteX: boolean = Math.abs(x) < Infinity;
  const finiteY: boolean = Math.abs(y) < Infinity;
  const finiteZ: boolean = Math.abs(z) < Infinity;
  if (!(finiteX && finiteY && finiteZ)) {
    const recovered: IAutoMovieVector3 | null = recover(
      { x: qx, y: qy, z: qz, w: qw }, { x: vx, y: vy, z: vz },
    );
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
