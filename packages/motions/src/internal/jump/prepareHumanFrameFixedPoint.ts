import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Prepare a fixed local point under a fixed floor heading, translated by each
 * supplied world origin. Arithmetic grouping matches point exactly.
 * Parameter yaw: The unchanged heading, degrees about world +Y.
 * Parameter local: The unchanged local point in metres, copied as scalar
 * products.
 * Returns: A fresh world point for each varying origin in metres.
 */
export function prepareHumanFrameFixedPoint(
  yaw: number,
  local: IAutoMovieVector3,
): (origin: IAutoMovieVector3) => IAutoMovieVector3 {
  const r: number = (yaw * Math.PI) / 180;
  const c: number = Math.cos(r);
  const s: number = Math.sin(r);
  const xc: number = local.x * c;
  const zs: number = local.z * s;
  const xs: number = local.x * s;
  const zc: number = local.z * c;
  const y: number = local.y;
  return (origin: IAutoMovieVector3): IAutoMovieVector3 => ({
    x: origin.x + xc + zs,
    y: origin.y + y,
    z: origin.z - xs + zc,
  });
}
