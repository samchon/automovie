import type { IAutoMovieVector3 } from "@automovie/interface";
import { add, scale, subtract } from "../vectors/vector3";

export function shortenPhysicalStanceSupport(
  points: readonly IAutoMovieVector3[],
  margin: number,
): IAutoMovieVector3[] {
  if (points.length < 2) return points.map((p) => ({ ...p }));
  let a: IAutoMovieVector3 = points[0]!;
  let b: IAutoMovieVector3 = points[0]!;
  let span: number = 0;
  for (const p of points)
    for (const q of points) {
      const d: number = Math.hypot(q.x - p.x, q.z - p.z);
      if (d > span) [a, b, span] = [p, q, d];
    }
  if (span <= 2 * margin) {
    const middle: IAutoMovieVector3 = scale(
      add(a, b),
      0.5,
    );
    return [middle];
  }
  const unit: IAutoMovieVector3 = scale(
    subtract(b, a),
    1 / span,
  );
  return [
    add(a, scale(unit, margin)),
    subtract(
      b,
      scale(unit, margin),
    ),
  ];
}
