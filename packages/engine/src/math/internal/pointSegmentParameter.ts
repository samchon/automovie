import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineMath } from "../AutoMovieEngineMath";
import { overflowsBinary64Math } from "./overflowsBinary64Math";

/*
 * The closest point's parameter along the segment, the start's 0 on a tie.
 * Shared by the distance and squared-distance readers so both use one scaled
 * projection.
 */
export function pointSegmentParameter(
  point: IAutoMovieVector3,
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): number {
  const ax: number = a.x;
  const ay: number = a.y;
  const az: number = a.z;
  const px: number = point.x;
  const py: number = point.y;
  const pz: number = point.z;
  const dx: number = b.x - ax;
  const dy: number = b.y - ay;
  const dz: number = b.z - az;
  const rx: number = ax - px;
  const ry: number = ay - py;
  const rz: number = az - pz;
  if (
    overflowsBinary64Math(dx) ||
    overflowsBinary64Math(dy) ||
    overflowsBinary64Math(dz) ||
    overflowsBinary64Math(rx) ||
    overflowsBinary64Math(ry) ||
    overflowsBinary64Math(rz)
  )
    throw new Error("Segment proximity coordinates or differences overflow.");
  const scale: number = Math.max(
    Math.abs(dx),
    Math.abs(dy),
    Math.abs(dz),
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
  if (length === 0 && Math.hypot(dx, dy, dz) > 0)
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
}
