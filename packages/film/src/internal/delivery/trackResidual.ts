import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieQuaternion } from "@automovie/interface";

export function trackResidual(property: string, a: ArrayLike<number>, b: ArrayLike<number>): number {
  if (!a.length || a.length !== b.length) return Infinity;
  if (property === "translation") return Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);
  if (property === "rotation") {
    // An exact sign flip preserves orientation, even when the stored
    // quaternion would change in the last bit on a second normalization.
    if (a.length !== 4) return Infinity;
    const scale: number = Math.max(Math.abs(a[0]!), Math.abs(a[1]!), Math.abs(a[2]!), Math.abs(a[3]!));
    // Reject zero or overflowed decoded quaternion scales before comparison.
    if (scale > 0 && scale < Infinity) {
      if (a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3] ||
        a[0] === -b[0]! && a[1] === -b[1]! && a[2] === -b[2]! && a[3] === -b[3]!) return 0;
      const other: number = Math.max(Math.abs(b[0]!), Math.abs(b[1]!), Math.abs(b[2]!), Math.abs(b[3]!));
      if (other > 0 && other < Infinity) {
        function read(tuple: ArrayLike<number>): IAutoMovieQuaternion {
          return { x: tuple[0]!, y: tuple[1]!, z: tuple[2]!, w: tuple[3]! };
        }
        return AutoMovieGeometryQuaternion.angleAfterNormalize(read(a), read(b));
      }
    }
    return Infinity;
  }
  let worst: number = 0;
  for (let i: number = 0; i < a.length; ++i) worst = Math.max(worst, Math.abs(a[i]! - b[i]!));
  return worst;
}
