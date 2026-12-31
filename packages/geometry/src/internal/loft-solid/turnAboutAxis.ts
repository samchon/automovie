import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import { writeSineCosine } from "../binary64/binary64Operations/writeSineCosine";
import type { ILoftFrame } from "./ILoftFrame";

/**
 * The places of a part that repeats evenly round an axis, the first as drawn. A
 * turn follows the right hand round the direction.
 */
export function turnAboutAxis(
  axis: { readonly point: AutoMovieVector3Tuple; readonly direction: AutoMovieVector3Tuple }, count: number,
): ILoftFrame[] {
  if (!Number.isSafeInteger(count) || count < 1)
    throw new RangeError("An axis turn count must be a positive integer.");
  const d: AutoMovieVector3Tuple | null = AutoMovieGeometrySolidVector.unit(axis.direction);
  if (!d) throw new RangeError("An axis needs a direction with a length.");
  const identity: ILoftFrame = {
    axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
    origin: [0, 0, 0],
  };
  if (count === 1) return [identity];
  const pair: Float64Array = new Float64Array(2);
  // The pivot only contributes its displacement perpendicular to the axis.
  // Two crosses give that displacement without subtracting a long axial term.
  const normal: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(d, axis.point);
  const radial: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.cross(normal, d);
  const [x, y, z]: AutoMovieVector3Tuple = d;
  return Array.from({ length: count }, (_, k): ILoftFrame => {
    if (k === 0) return identity;
    const angle: number = 2 * Math.PI * k / count;
    writeSineCosine(angle, pair, 0);
    const s: number = pair[0]!;
    const c: number = pair[1]!;
    // sin²/(1+cos) avoids cancellation near a whole turn.
    const q: number = c > 0 ? s * s / (1 + c) : 1 - c;
    const xy: number = q * x * y;
    const yz: number = q * y * z;
    const zx: number = q * z * x;
    const sx: number = s * x, sy: number = s * y, sz: number = s * z;
    return {
      axes: [
        [c + q * x * x, xy + sz, zx - sy],
        [xy - sz, c + q * y * y, yz + sx],
        [zx + sy, yz - sx, c + q * z * z],
      ],
      origin: [
        q * radial[0] - s * normal[0],
        q * radial[1] - s * normal[1],
        q * radial[2] - s * normal[2],
      ],
    };
  });
}
