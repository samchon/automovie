import type { IAutoMovieVector2 } from "@automovie/interface";

export function cutMeet(
  a: IAutoMovieVector2, b: IAutoMovieVector2,
  c: IAutoMovieVector2, d: IAutoMovieVector2,
): IAutoMovieVector2 | undefined {
  const dx: number = b.x - a.x;
  const dy: number = b.y - a.y;
  const ex: number = d.x - c.x;
  const ey: number = d.y - c.y;
  const det: number = dx * ey - dy * ex;
  if (!det) return undefined;
  const t: number = ((c.x - a.x) * ey - (c.y - a.y) * ex) / det;
  return { x: a.x + dx * t, y: a.y + dy * t };
}
