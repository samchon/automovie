import type {
  IAutoMovieGarmentDart,
  IAutoMovieGarmentPanel,
  IAutoMovieVector2,
} from "@automovie/interface";

import { cutLegs } from "./cutLegs";
import { cutLength } from "./cutLength";
import { hypotBinary64 } from "../binary64/binary64Operations";

/** The ring of cloth that a dart takes up: its stretch of the run, then its legs. */
export function cutMouth(
  panel: IAutoMovieGarmentPanel,
  dart: IAutoMovieGarmentDart,
): IAutoMovieVector2[] {
  const points: readonly IAutoMovieVector2[] = panel.edges.find(
    (edge) => edge.id === dart.edge,
  )!.points;
  const length: number = cutLength(points);
  const [first, second] = cutLegs(panel.edges, dart);
  const ring: IAutoMovieVector2[] = [first.points[0]!];
  let distance: number = 0;
  for (let i: number = 1; i + 1 < points.length; ++i) {
    distance +=
      hypotBinary64(points[i]!.x - points[i - 1]!.x, points[i]!.y - points[i - 1]!.y);
    if (distance > dart.from * length && distance < dart.to * length)
      ring.push(points[i]!);
  }
  ring.push(...second.points, ...first.points.slice(1, -1).reverse());
  return ring;
}
