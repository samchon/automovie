import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineMath } from "../AutoMovieEngineMath";

/*
 * Prepare the closest point's parameter along a segment, the start's 0 on a tie.
 * Shared by the distance and squared-distance readers so both use one scaled
 * projection.
 */
export function preparePointSegmentParameter(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): (point: IAutoMovieVector3) => number {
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
  const spans: boolean = Math.hypot(dx, dy, dz) > 0;
  return (point: IAutoMovieVector3): number => {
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
    if (scale === 0) return 0;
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
    let along: number = 0;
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
    return along;
  };
}
