import type {
  IAutoMoviePatternPoint,
  IAutoMoviePlanarPoint,
  IAutoMoviePlanarRegion,
} from "@automovie/interface";

import { subtractPolygons } from "../polygon-clipping/subtractPolygons";
import { clipPatternPolygon } from "./clipPatternPolygon";
import type { IPatternSpan } from "./IPatternSpan";
import { spanOf } from "./spanOf";

/**
 * Cut the exclusions out of one laid outline.
 *
 * A far larger exclusion is first trimmed to a box one outline span beyond the
 * outline, so the grid of the subtraction follows the piece and not the room.
 * The box stays clear of the outline, so the cut edges keep their lines.
 */
export function punchPatternOutline(
  outline: readonly IAutoMoviePatternPoint[],
  exclusions: readonly (readonly IAutoMoviePatternPoint[])[],
): IAutoMoviePlanarRegion[] {
  if (exclusions.length === 0) return [{ outer: outline.map(planar) }];
  const { minU, maxU, minV, maxV }: IPatternSpan = spanOf(outline);
  const margin: number = Math.max(maxU - minU, maxV - minV);
  const box: IAutoMoviePatternPoint[] = [
    { u: minU - margin, v: minV - margin },
    { u: maxU + margin, v: minV - margin },
    { u: maxU + margin, v: maxV + margin },
    { u: minU - margin, v: maxV + margin },
  ];
  return subtractPolygons(
    [outline.map(planar)],
    exclusions.map(
      (exclusion: readonly IAutoMoviePatternPoint[]): IAutoMoviePlanarPoint[] =>
        clipPatternPolygon(exclusion, box).map(planar),
    ),
  );
}

function planar({ u, v }: IAutoMoviePatternPoint): IAutoMoviePlanarPoint {
  return { x: u, y: v };
}
