import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

/**
 * Find the nearest points of two segments, on the first one and on the second one.
 *
 * The distance of the two lines is a quadratic form of both shares. Its least value is
 * taken, brought into the first segment, answered on the second one, and answered back
 * when that leaves it. Of parallel segments one pair of the nearest points is given. A
 * segment may be one point.
 *
 * @reference Ericson, Real-Time Collision Detection (2005), section 5.1.9.
 */
export function nearestOnSegments(
  [a, b]: readonly [Vector, Vector],
  [c, d]: readonly [Vector, Vector],
): readonly [Vector, Vector] {
  const inside = (share: number): number => Math.min(1, Math.max(0, share));
  const along: Vector = V.subtract(b, a);
  const beside: Vector = V.subtract(d, c);
  const from: Vector = V.subtract(a, c);
  const [aa, bb, ab]: readonly [number, number, number] = [
    V.dot(along, along),
    V.dot(beside, beside),
    V.dot(along, beside),
  ];
  const [af, bf]: readonly [number, number] = [
    V.dot(along, from),
    V.dot(beside, from),
  ];

  let first: number = 0;
  let second: number = 0;
  if (aa === 0) second = bb === 0 ? 0 : inside(bf / bb);
  else if (bb === 0) first = inside(-af / aa);
  else {
    // Subtracting the squared dot product from aa * bb loses shallow crossings.
    const normal = V.cross(along, beside);
    const scale = Math.max(
      Math.abs(normal.x),
      Math.abs(normal.y),
      Math.abs(normal.z),
    );
    if (scale > 0) {
      const unit = V.scale(normal, 1 / scale);
      first =
        inside(V.dot(V.cross(beside, from), unit) / V.dot(unit, unit) / scale);
    }
    const free: number = (ab * first + bf) / bb;
    second = inside(free);
    if (free !== second) first = inside((ab * second - af) / aa);
  }
  return [V.addScaled(a, along, first), V.addScaled(c, beside, second)];
}
