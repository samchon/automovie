import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineMath } from "../AutoMovieEngineMath";

export namespace pointSegmentParameter {
  /** Prepare the Euclidean distance to a segment. */
  export function preparePointSegmentLength(
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
  ): (point: IAutoMovieVector3) => number {
    return preparePointSegmentMeasurement(a, b, measureLength);
  }

  /** Prepare the squared Euclidean distance to a segment. */
  export function preparePointSegmentSquaredLength(
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
  ): (point: IAutoMovieVector3) => number {
    return preparePointSegmentMeasurement(a, b, measureSquaredLength);
  }

  /** Prepare a strict distance limit for a nonnegative radius in metres. */
  export function preparePointSegmentExceeds(
    a: IAutoMovieVector3,
    b: IAutoMovieVector3,
    radius: number,
  ): (point: IAutoMovieVector3) => boolean {
    const limit: number = radius * radius;
    if (limit < 2 ** -1022 || limit > 2 ** 1000)
      return preparePointSegmentMeasurement(
        a,
        b,
        (x, y, z): boolean => measureLength(x, y, z) > radius,
      );
    // Leave room for the three products and two sums, the rounded radius
    // square, and the rounding of the original scaled Euclidean norm.
    const roundoff: number = 8 * Number.EPSILON * limit;
    const lower: number = limit - roundoff;
    const upper: number = limit + roundoff;
    return preparePointSegmentMeasurement(a, b, (x, y, z): boolean => {
      const squared: number = measureSquaredLength(x, y, z);
      if (squared < lower) return false;
      if (squared > upper && squared <= Number.MAX_VALUE) return true;
      return measureLength(x, y, z) > radius;
    });
  }
}

/**
 * Project onto the closed segment with scaled differences, choosing its start
 * on a tie. Pass the reconstructed witness's residual in metres to the
 * measurement.
 */
function preparePointSegmentMeasurement<T>(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  measure: (x: number, y: number, z: number) => T,
): (point: IAutoMovieVector3) => T {
  const ax: number = a.x;
  const ay: number = a.y;
  const az: number = a.z;
  const dx: number = b.x - ax;
  const dy: number = b.y - ay;
  const dz: number = b.z - az;
  const overflowing: boolean =
    AutoMovieEngineMath.overflowsBinary64(dx) ||
    AutoMovieEngineMath.overflowsBinary64(dy) ||
    AutoMovieEngineMath.overflowsBinary64(dz);
  const widest: number = Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz));
  const spans: boolean = widest > 0;
  return (point: IAutoMovieVector3): T => {
    const rx: number = ax - point.x;
    const ry: number = ay - point.y;
    const rz: number = az - point.z;
    if (
      overflowing ||
      AutoMovieEngineMath.overflowsBinary64(rx) ||
      AutoMovieEngineMath.overflowsBinary64(ry) ||
      AutoMovieEngineMath.overflowsBinary64(rz)
    )
      throw new Error("Segment proximity coordinates or differences overflow.");
    const scale: number = Math.max(
      widest,
      Math.abs(rx),
      Math.abs(ry),
      Math.abs(rz),
    );
    let along: number = 0;
    if (scale !== 0) {
      const ux: number = dx / scale;
      const uy: number = dy / scale;
      const uz: number = dz / scale;
      const x: number = rx / scale;
      const y: number = ry / scale;
      const z: number = rz / scale;
      const length: number = ux * ux + uy * uy + uz * uz;
      if (length === 0 && spans)
        throw new Error(
          "Segment proximity cannot represent a nonzero scaled span.",
        );
      if (length > 0) {
        const projected: number = AutoMovieEngineMath.clampUnitInterval(
          -(ux * x + uy * y + uz * z) / length,
        );
        if (
          Math.hypot(x + ux * projected, y + uy * projected, z + uz * projected) <
          Math.hypot(x, y, z)
        )
          along = projected;
      }
    }
    return measure(
      ax + dx * along - point.x,
      ay + dy * along - point.y,
      az + dz * along - point.z,
    );
  };
}

/** Measure the residual in metres with the scale-safe Euclidean norm. */
function measureLength(x: number, y: number, z: number): number {
  const distance: number = Math.hypot(x, y, z);
  if (AutoMovieEngineMath.overflowsBinary64(distance))
    throw new Error("Segment proximity cannot represent its witness distance.");
  return distance;
}

/** Measure the residual in square metres. */
function measureSquaredLength(x: number, y: number, z: number): number {
  return x * x + y * y + z * z;
}
