import type { IAutoMovieVector2 } from "@automovie/interface";

/** Bernstein basis. Bound the allocation before sampling author input. */
export function garmentQuadratic(
  start: IAutoMovieVector2,
  control: IAutoMovieVector2,
  end: IAutoMovieVector2,
  segments: number,
): readonly IAutoMovieVector2[] {
  if (!Number.isInteger(segments) || segments < 1 || segments > 4096 ||
      ![start, control, end].every((p: IAutoMovieVector2): boolean => Number.isFinite(p.x) && Number.isFinite(p.y))) return [];
  const points: IAutoMovieVector2[] = [start];
  for (let i: number = 1; i < segments; ++i) {
    const t: number = i / segments;
    const a: number = (1 - t) * (1 - t);
    const b: number = 2 * t * (1 - t);
    const c: number = t * t;
    const x: number = a * start.x + b * control.x + c * end.x;
    const y: number = a * start.y + b * control.y + c * end.y;
    if (!Number.isFinite(x) || !Number.isFinite(y)) return [];
    points.push({ x, y });
  }
  points.push(end);
  return points;
}
