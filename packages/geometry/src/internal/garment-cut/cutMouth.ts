import type { IAutoMovieGarmentDart, IAutoMovieGarmentPanel, IAutoMovieVector2 } from "@automovie/interface";

import { cutLength } from "./cutLength";
import { cutStation } from "./cutStation";

/** The ring of cloth that a dart takes up: its stretch of the run, then its apex. */
export function cutMouth(panel: IAutoMovieGarmentPanel, dart: IAutoMovieGarmentDart): IAutoMovieVector2[] {
  const points: readonly IAutoMovieVector2[] = panel.edges.find((edge) => edge.id === dart.edge)!.points;
  const length: number = cutLength(points);
  const ring: IAutoMovieVector2[] = [dart.from === 0 ? points[0]! : cutStation(points, dart.from * length)];
  let distance: number = 0;
  for (let i: number = 1; i + 1 < points.length; ++i) {
    distance += Math.hypot(points[i]!.x - points[i - 1]!.x, points[i]!.y - points[i - 1]!.y);
    if (distance > dart.from * length && distance < dart.to * length) ring.push(points[i]!);
  }
  ring.push(dart.to === 1 ? points[points.length - 1]! : cutStation(points, dart.to * length), dart.apex);
  return ring;
}
