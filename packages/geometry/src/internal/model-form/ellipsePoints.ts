import type { IAutoMovieModelEllipticArc, IAutoMovieVector2 } from "@automovie/interface";

import { ellipseAxes } from "./ellipseAxes";
import { radialDirections } from "./radialDirections";

export function ellipsePoints(arc: IAutoMovieModelEllipticArc): IAutoMovieVector2[] {
  const { center, from, to, segments } = arc;
  const radii = ellipseAxes(arc);
  const forward: boolean = to > from;
  const points: IAutoMovieVector2[] = radialDirections(segments,
    forward ? { from, to } : { from: -from, to: -to }, arc.touch);
  return points.map((p: IAutoMovieVector2): IAutoMovieVector2 => ({
    x: center.x + p.x * radii.x, y: center.y + (forward ? p.y : -p.y) * radii.y,
  }));
}
