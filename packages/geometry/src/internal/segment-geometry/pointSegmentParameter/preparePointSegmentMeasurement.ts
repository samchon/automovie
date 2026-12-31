import type { IAutoMovieVector3 } from "@automovie/interface";

import { hypotBinary64 } from "../../binary64/binary64Operations/hypotBinary64";
import { overflowsBinary64 } from "../../binary64/overflowsBinary64";
import { clampUnitInterval } from "../../scalar-arithmetic/scalarArithmetic/clampUnitInterval";

/**
 * Project onto the closed segment with scaled differences, choosing its start
 * on a tie. Pass the witness's residual in metres to the measurement. A witness
 * at an end is that supplied end. An interior one is rebuilt from its share.
 *
 * The direction scaled by the segment's widest side is prepared once and serves
 * every point no farther than that side from the start.
 */
export function preparePointSegmentMeasurement<T>(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
  measure: (x: number, y: number, z: number) => T,
): (point: IAutoMovieVector3) => T {
  const ax: number = a.x;
  const ay: number = a.y;
  const az: number = a.z;
  const bx: number = b.x;
  const by: number = b.y;
  const bz: number = b.z;
  const dx: number = bx - ax;
  const dy: number = by - ay;
  const dz: number = bz - az;
  const overflowing: boolean =
    overflowsBinary64(dx) ||
    overflowsBinary64(dy) ||
    overflowsBinary64(dz);
  const widest: number = Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz));
  const spans: boolean = widest > 0;
  const nearX: number = spans ? dx / widest : 0;
  const nearY: number = spans ? dy / widest : 0;
  const nearZ: number = spans ? dz / widest : 0;
  const nearLength: number = nearX * nearX + nearY * nearY + nearZ * nearZ;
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
      const near: boolean = scale === widest;
      const ux: number = near ? nearX : dx / scale;
      const uy: number = near ? nearY : dy / scale;
      const uz: number = near ? nearZ : dz / scale;
      const x: number = rx / scale;
      const y: number = ry / scale;
      const z: number = rz / scale;
      const length: number = near
        ? nearLength
        : ux * ux + uy * uy + uz * uz;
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
    // Adding a rounded difference to the start can miss the far end entirely.
    if (along === 1) return measure(bx - point.x, by - point.y, bz - point.z);
    return measure(
      ax + dx * along - point.x,
      ay + dy * along - point.y,
      az + dz * along - point.z,
    );
  };
}
