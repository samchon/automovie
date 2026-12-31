import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Snapshot a segment and return its linear interpolator.
 *
 * Later edits of `from` and `to` do not reach the interpolator. A ratio outside
 * [0, 1] extrapolates, and each call returns a fresh vector.
 */
export function prepareLerp(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): (ratio: number) => IAutoMovieVector3 {
  const x0: number = from.x;
  const y0: number = from.y;
  const z0: number = from.z;
  const x1: number = to.x;
  const y1: number = to.y;
  const z1: number = to.z;
  const dx: number = x1 - x0;
  const dy: number = y1 - y0;
  const dz: number = z1 - z0;
  const convexX: boolean = Math.abs(dx) === Infinity;
  const convexY: boolean = Math.abs(dy) === Infinity;
  const convexZ: boolean = Math.abs(dz) === Infinity;
  return (ratio: number): IAutoMovieVector3 => {
    if (ratio === 0) return { x: x0, y: y0, z: z0 };
    if (ratio === 1) return { x: x1, y: y1, z: z1 };
    const rest: number = 1 - ratio;
    const lerpAxis = (v0: number, v1: number, dv: number, convex: boolean): number => {
      const primary: number = convex ? rest * v0 + ratio * v1 : v0 + dv * ratio;
      if (Math.abs(primary) < Infinity) return primary;
      // Endpoint-relative fallback avoids intermediate overflow when extrapolating past v1.
      if (!convex && ratio > 1) {
        const fromEnd: number = v1 + (ratio - 1) * dv;
        if (Math.abs(fromEnd) < Infinity) return fromEnd;
      }
      // Power-of-two downscale fallback for wide extrapolations whose answer still fits in binary64.
      const scaled: number = rest * (v0 * 0.25) + ratio * (v1 * 0.25);
      return scaled * 4;
    };
    return {
      x: lerpAxis(x0, x1, dx, convexX),
      y: lerpAxis(y0, y1, dy, convexY),
      z: lerpAxis(z0, z1, dz, convexZ),
    };
  };
}
