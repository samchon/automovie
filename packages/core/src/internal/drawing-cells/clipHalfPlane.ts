import type { IAutoMovieDrawingPoint } from "@automovie/interface";

/*
 * Keep the part of a convex page polygon where `a x + b y <= c`.
 */
export function clipHalfPlane(
  polygon: readonly IAutoMovieDrawingPoint[],
  a: number,
  b: number,
  c: number,
): IAutoMovieDrawingPoint[] {
  const out: IAutoMovieDrawingPoint[] = [];
  for (let index: number = 0; index < polygon.length; ++index) {
    const current: IAutoMovieDrawingPoint = polygon[index]!;
    const next: IAutoMovieDrawingPoint = polygon[(index + 1) % polygon.length]!;
    const dCurrent: number = a * current.x + b * current.y - c;
    const dNext: number = a * next.x + b * next.y - c;
    if (dCurrent <= 0) out.push(current);
    if (dCurrent * dNext < 0) {
      const t: number = dCurrent / (dCurrent - dNext);
      out.push({
        x: current.x + (next.x - current.x) * t,
        y: current.y + (next.y - current.y) * t,
      });
    }
  }
  return out;
}
