import type { IAutoMovieVector3 } from "@automovie/interface";

import { hypotBinary64 } from "../../binary64/binary64Operations/hypotBinary64";
import { overflowsBinary64 } from "../../binary64/overflowsBinary64";
import { clampUnitInterval } from "../../scalar-arithmetic/scalarArithmetic/clampUnitInterval";

/**
 * Project onto the closed segment with scaled differences, choosing its start
 * on a tie. Pass the reconstructed witness's residual in metres to the
 * measurement.
 */
export function preparePointSegmentMeasurement<T>(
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
    overflowsBinary64(dx) ||
    overflowsBinary64(dy) ||
    overflowsBinary64(dz);
  const widest: number = Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz));
  const spans: boolean = widest > 0;
  return (point: IAutoMovieVector3): T => {
    const rx: number = ax - point.x;
    const ry: number = ay - point.y;
    const rz: number = az - point.z;
    if (
      overflowing ||
      overflowsBinary64(rx) ||
      overflowsBinary64(ry) ||
      overflowsBinary64(rz)
    )
      throw new RangeError("Segment proximity coordinates or differences overflow.");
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
        throw new RangeError(
          "Segment proximity cannot represent a nonzero scaled span.",
        );
      if (length > 0) {
        const projected: number = clampUnitInterval(
          -(ux * x + uy * y + uz * z) / length,
        );
        if (
          hypotBinary64(x + ux * projected, y + uy * projected, z + uz * projected) <
          hypotBinary64(x, y, z)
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
