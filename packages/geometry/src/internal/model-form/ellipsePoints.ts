import type { IAutoMovieModelEllipticArc, IAutoMovieProfilePoint } from "@automovie/interface";

import { radialDirections } from "./radialDirections";

export function ellipsePoints(arc: IAutoMovieModelEllipticArc): IAutoMovieProfilePoint[] {
  const { radii, center, from, to, segments } = arc;
  if (!("y" in radii) || !(radii.x > 0 && radii.y > 0))
    throw new RangeError("A sampled arc requires two positive measured semi-axes");
  const forward: boolean = to > from;
  const points: IAutoMovieProfilePoint[] = radialDirections(segments,
    forward ? { from, to } : { from: -from, to: -to }, arc.touch);
  return points.map((p: IAutoMovieProfilePoint): IAutoMovieProfilePoint => ({
    x: center.x + p.x * radii.x, y: center.y + (forward ? p.y : -p.y) * radii.y,
  }));
}
