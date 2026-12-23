import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Solve one damped least-squares step, `J^T (J J^T + d I)^-1 e`.
 *
 * The damping is taken relative to the mean diagonal of `J J^T`, so it means
 * the same for a finger and for a crane. A coordinate that is not free keeps
 * its value, and without any effect of the free ones no coordinate moves.
 *
 * @param columns Movement of the end per unit of each coordinate.
 * @param error Movement of the end that is wanted.
 */
export function solveDampedStep(
  columns: readonly IAutoMovieVector3[],
  free: readonly boolean[],
  error: IAutoMovieVector3,
  damping: number,
): number[] {
  let xx: number = 0;
  let xy: number = 0;
  let xz: number = 0;
  let yy: number = 0;
  let yz: number = 0;
  let zz: number = 0;
  columns.forEach((column, index): void => {
    if (free[index] !== true) return;
    xx += column.x * column.x;
    xy += column.x * column.y;
    xz += column.x * column.z;
    yy += column.y * column.y;
    yz += column.y * column.z;
    zz += column.z * column.z;
  });
  const mean: number = (xx + yy + zz) / 3;
  if (mean === 0) return columns.map(() => 0);
  xx += damping * mean;
  yy += damping * mean;
  zz += damping * mean;
  const cxx: number = yy * zz - yz * yz;
  const cxy: number = xz * yz - xy * zz;
  const cxz: number = xy * yz - xz * yy;
  const cyy: number = xx * zz - xz * xz;
  const cyz: number = xy * xz - xx * yz;
  const czz: number = xx * yy - xy * xy;
  const determinant: number = xx * cxx + xy * cxy + xz * cxz;
  const y: IAutoMovieVector3 = {
    x: (cxx * error.x + cxy * error.y + cxz * error.z) / determinant,
    y: (cxy * error.x + cyy * error.y + cyz * error.z) / determinant,
    z: (cxz * error.x + cyz * error.y + czz * error.z) / determinant,
  };
  return columns.map((column, index) =>
    free[index] === true
      ? column.x * y.x + column.y * y.y + column.z * y.z
      : 0,
  );
}
