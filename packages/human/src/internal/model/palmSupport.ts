import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Point } from "@automovie/interface";

/**
 * The thumb capsule's proximal ball stays on the hand through every thumb
 * rotation. A plane bearing the palm must clear that ball as well as the
 * palm hull. Roll the support onto a real edge at the mid-hand station.
 */
export function palmSupport(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  thumb: { centre: Point; radius: number },
  axis: Point,
  station: Point,
  outward: Point,
): { point: Point; normal: Point } {
  const points = Array.from(
    { length: positions.length / 3 },
    (_, i): Point => ({
      x: positions[3 * i]!,
      y: positions[3 * i + 1]!,
      z: positions[3 * i + 2]!,
    }),
  );
  const levels = points.map((p) => V.dot(V.subtract(p, station), axis));
  const scale = Math.max(
    ...points.map((p) => V.length(p)),
    V.length(thumb.centre),
    thumb.radius,
  );
  // Roundoff of the normalized cross product and the signed support distances.
  const roundoff = 64 * Number.EPSILON * scale;
  let best: { point: Point; normal: Point } | undefined;
  let score = 0;
  for (let i = 0; i < indices.length; ++i) {
    const a = indices[i]!;
    const b = indices[i % 3 === 2 ? i - 2 : i + 1]!;
    // Every edge occurs in both directions on the closed hand.
    if (!(levels[a]! <= 0 && levels[b]! > 0)) continue;
    const start = points[a]!;
    const end = points[b]!;
    const edge = V.normalize(V.subtract(end, start));
    const offset = V.subtract(thumb.centre, start);
    const across = V.addScaled(offset, edge, -V.dot(offset, edge));
    const length = V.length(across);
    if (length < thumb.radius) continue;
    // In the plane perpendicular to the edge, the normal's component
    // towards the centre is -radius / distance for either tangent.
    const radial = V.scale(across, 1 / length);
    const lateral = V.cross(radial, edge);
    const cosine = -thumb.radius / length;
    const sine = Math.sqrt(1 - cosine * cosine);
    for (const sign of [-1, 1]) {
      const normal = V.addScaled(V.scale(radial, cosine), lateral, sign * sine);
      const alignment = V.dot(normal, outward);
      if (alignment <= score || normal.y >= 0 ||
          points.some((p) => V.dot(V.subtract(p, start), normal) > roundoff)) continue;
      const point = V.prepareLerp(start, end)(
        -levels[a]! / (levels[b]! - levels[a]!),
      );
      best = { point, normal };
      score = alignment;
    }
  }
  if (!best)
    throw new Error("No palmar edge supports the hand and thumb base.");
  return best;
}
