import type {
  IAutoMovieConstructionCurve,
  IAutoMovieMark,
} from "@automovie/interface";

import { MARK_CONSTRUCTION_CURVES_LEGEND } from "./MARK_CONSTRUCTION_CURVES_LEGEND";

export function markConstructionCurves(
  curves: readonly IAutoMovieConstructionCurve[],
  anchor: string,
): IAutoMovieMark[] {
  return curves.map(
    (curve: IAutoMovieConstructionCurve): IAutoMovieMark => ({
      path: anchor === "" ? curve.id : `${anchor}/${curve.id}`,
      kind: `curve/${curve.kind}`,
      label: MARK_CONSTRUCTION_CURVES_LEGEND[curve.kind].label,
      color: MARK_CONSTRUCTION_CURVES_LEGEND[curve.kind].color,
      shape: { type: "polyline", points: curve.points, closed: curve.closed },
      flagged: curve.flagged,
      anchor,
    }),
  );
}
