import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * Evaluate the recipient's shortest spherical arc between unit endpoints.
 * For endpoint separation theta on the unit sphere, the chord length is
 * 2 sin(theta / 2). This preserves small nonzero angles even when the dot
 * rounds to one. Normalized linear blending has a different angular speed.
 */
export function prepareDeliveryArc(
  a: IAutoMovieQuaternion,
  b: IAutoMovieQuaternion,
): (ratio: number) => IAutoMovieQuaternion {
  const sign: number = a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w < 0
    ? -1
    : 1;
  const x: number = b.x * sign;
  const y: number = b.y * sign;
  const z: number = b.z * sign;
  const w: number = b.w * sign;
  const angle: number =
    2 *
    AutoMovieGeometryMath.asin(
      AutoMovieGeometryMath.hypot(a.x - x, a.y - y, a.z - z, a.w - w) / 2,
    );
  if (angle === 0) return (): IAutoMovieQuaternion => a;
  const denominator: number = AutoMovieGeometryMath.sin(angle);
  return (ratio: number): IAutoMovieQuaternion => {
    const left: number =
      AutoMovieGeometryMath.sin((1 - ratio) * angle) / denominator;
    const right: number =
      AutoMovieGeometryMath.sin(ratio * angle) / denominator;
    return {
      x: left * a.x + right * x,
      y: left * a.y + right * y,
      z: left * a.z + right * z,
      w: left * a.w + right * w,
    };
  };
}
