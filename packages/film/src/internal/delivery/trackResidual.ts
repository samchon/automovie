import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieQuaternion } from "@automovie/interface";

export function trackResidual(property: string, a: ArrayLike<number>, b: ArrayLike<number>): number {
  if (!a.length || a.length !== b.length) return Infinity;
  if (property === "translation") return Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);
  if (property === "rotation") {
    function read(tuple: ArrayLike<number>): IAutoMovieQuaternion {
      return { x: tuple[0]!, y: tuple[1]!, z: tuple[2]!, w: tuple[3]! };
    }
    return AutoMovieGeometryQuaternion.angleAfterNormalize(read(a), read(b));
  }
  let worst: number = 0;
  for (let i: number = 0; i < a.length; ++i) worst = Math.max(worst, Math.abs(a[i]! - b[i]!));
  return worst;
}
