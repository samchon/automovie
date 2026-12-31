import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";

/**
 * Accumulate the largest angle between pairs of packed unit normals.
 *
 * Keep the cross magnitude as well as the dot so a small bend survives
 * rounding of its cosine to one. In either quadrant the determinant of
 * two (cosine, sine) pairs orders their angles. Only the winner needs atan2.
 * An absent normal on a folded triangle supplies no angle.
 */
export function maximumNormalAngle(): {
  include: (data: ArrayLike<number>, a: number, b: number) => void;
  degrees: () => number;
} {
  let sine: number = 0;
  let cosine: number = 1;
  function include(data: ArrayLike<number>, a: number, b: number): void {
    const x: number = data[a]!;
    const y: number = data[a + 1]!;
    const z: number = data[a + 2]!;
    const u: number = data[b]!;
    const v: number = data[b + 1]!;
    const w: number = data[b + 2]!;
    const dot: number = x * u + y * v + z * w;
    if (dot >= 0 && cosine < 0) return;
    const cross: number = hypotBinary64(y * w - z * v, z * u - x * w, x * v - y * u);
    if ((dot < 0 && cosine >= 0) || cross * cosine > sine * dot) {
      sine = cross;
      cosine = dot;
    }
  }
  return {
    include,
    degrees: (): number =>
      sine === 0 ? (cosine < 0 ? 180 : 0) : atan2Binary64(sine, cosine) * (180 / Math.PI),
  };
}
