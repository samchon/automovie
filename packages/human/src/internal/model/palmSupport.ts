import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The thumb capsule's proximal ball stays on the hand through every thumb
 * rotation. A plane bearing the palm must clear that ball as well as the
 * palm hull. Roll the support onto a real edge at the mid-hand station.
 */
export function palmSupport(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  thumb: { centre: IAutoMovieVector3; radius: number },
  axis: IAutoMovieVector3,
  station: IAutoMovieVector3,
  outward: IAutoMovieVector3,
): { point: IAutoMovieVector3; normal: IAutoMovieVector3 } {
  const points = Array.from(
    { length: positions.length / 3 },
    (_, i): IAutoMovieVector3 => ({
      x: positions[3 * i]!,
      y: positions[3 * i + 1]!,
      z: positions[3 * i + 2]!,
    }),
  );
  const levels = points.map((p) => AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.subtract(p, station), axis));
  const scale = Math.max(
    ...points.map((p) => AutoMovieGeometryVector3.length(p)),
    AutoMovieGeometryVector3.length(thumb.centre),
    thumb.radius,
  );
  // Roundoff of the normalized cross product and the signed support distances.
  const roundoff = 64 * Number.EPSILON * scale;
  let best: { point: IAutoMovieVector3; normal: IAutoMovieVector3 } | undefined;
  let score = 0;
  for (let i = 0; i < indices.length; ++i) {
    const a = indices[i]!;
    const b = indices[i % 3 === 2 ? i - 2 : i + 1]!;
    // Every edge occurs in both directions on the closed hand.
    if (levels[a]! > 0 || levels[b]! <= 0) continue;
    const start = points[a]!;
    const end = points[b]!;
    const edge = AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.subtract(end, start));
    const offset = AutoMovieGeometryVector3.subtract(thumb.centre, start);
    const across = AutoMovieGeometryVector3.addScaled(offset, edge, -AutoMovieGeometryVector3.dot(offset, edge));
    const length = AutoMovieGeometryVector3.length(across);
    if (length < thumb.radius) continue;
    // In the plane perpendicular to the edge, the normal's component
    // towards the centre is -radius / distance for either tangent.
    const radial = AutoMovieGeometryVector3.scale(across, 1 / length);
    const lateral = AutoMovieGeometryVector3.cross(radial, edge);
    const cosine = -thumb.radius / length;
    const sine = Math.sqrt(1 - cosine * cosine);
    for (const sign of [-1, 1]) {
      const normal = AutoMovieGeometryVector3.addScaled(AutoMovieGeometryVector3.scale(radial, cosine), lateral, sign * sine);
      const alignment = AutoMovieGeometryVector3.dot(normal, outward);
      if (alignment <= score || normal.y >= 0 ||
          points.some((p) => AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.subtract(p, start), normal) > roundoff)) continue;
      const point = AutoMovieGeometryVector3.prepareLerp(start, end)(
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
