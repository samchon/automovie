import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type { IAutoMovieExportSource } from "@automovie/interface";

import { DELIVERY_PROPERTIES } from "./DELIVERY_PROPERTIES";

export function trackResidual(
  property: IAutoMovieExportSource.IChannel["path"], a: ArrayLike<number>, b: ArrayLike<number>,
): number {
  const { measure } = DELIVERY_PROPERTIES[property];
  if (!a.length || a.length !== b.length) return Infinity;
  if (measure === "distance") {
    const dx: number = a[0]! - b[0]!;
    const dy: number = a[1]! - b[1]!;
    const dz: number = a[2]! - b[2]!;
    if (dx === 0 && dy === 0 && dz === 0) return 0;
    const sq: number = dx * dx + dy * dy + dz * dz;
    return sq >= 1e-300 && sq <= 1e300
      ? Math.sqrt(sq)
      : AutoMovieGeometryMath.hypot(dx, dy, dz);
  }
  if (measure === "turn") {
    // An exact sign flip preserves orientation, even when the stored
    // quaternion would change in the last bit on a second normalization.
    if (a.length !== 4) return Infinity;
    const a0: number = a[0]!;
    const a1: number = a[1]!;
    const a2: number = a[2]!;
    const a3: number = a[3]!;
    const scale: number = Math.max(
      Math.abs(a0),
      Math.abs(a1),
      Math.abs(a2),
      Math.abs(a3),
    );
    // Reject zero or overflowed decoded quaternion scales before comparison.
    if (scale > 0 && scale < Infinity) {
      const b0: number = b[0]!;
      const b1: number = b[1]!;
      const b2: number = b[2]!;
      const b3: number = b[3]!;
      if ((a0 === b0 && a1 === b1 && a2 === b2 && a3 === b3) ||
        (a0 === -b0 && a1 === -b1 && a2 === -b2 && a3 === -b3)) return 0;
      const other: number = Math.max(
        Math.abs(b0),
        Math.abs(b1),
        Math.abs(b2),
        Math.abs(b3),
      );
      if (other > 0 && other < Infinity) {
        return AutoMovieGeometryQuaternion.angleAfterNormalize(
          { x: a0, y: a1, z: a2, w: a3 },
          { x: b0, y: b1, z: b2, w: b3 },
        );
      }
    }
    return Infinity;
  }
  let worst: number = 0;
  for (let i: number = 0; i < a.length; ++i) {
    const d: number = Math.abs(a[i]! - b[i]!);
    if (d > worst) worst = d;
  }
  return worst;
}
