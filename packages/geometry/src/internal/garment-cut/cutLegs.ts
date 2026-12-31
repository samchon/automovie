import type {
  IAutoMovieGarmentDart,
  IAutoMovieGarmentLeg,
  IAutoMovieGarmentPanel,
  IAutoMovieVector2,
} from "@automovie/interface";

import { cutLength } from "./cutLength";
import { prepareCutStation } from "./prepareCutStation";

/** The two legs of a dart on an edge, both from the edge to the tip. */
export function cutLegs(
  edges: IAutoMovieGarmentPanel["edges"], dart: IAutoMovieGarmentDart,
): readonly [IAutoMovieGarmentLeg, IAutoMovieGarmentLeg] {
  if (dart.legs) return dart.legs;
  const points: readonly IAutoMovieVector2[] = edges.find(
    (edge) => edge.id === dart.edge,
  )!.points;
  const length: number = cutLength(points);
  const at: (distance: number) => IAutoMovieVector2 = prepareCutStation(points);
  const p: IAutoMovieVector2 = at(dart.from * length);
  const q: IAutoMovieVector2 = at(dart.to * length);
  return [{ points: [p, dart.apex] }, { points: [q, dart.apex] }];
}
