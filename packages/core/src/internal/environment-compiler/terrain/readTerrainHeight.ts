import type {
  IAutoMovieHeightRule,
  IAutoMoviePlanarPoint,
} from "@automovie/interface";

import { prepareGroundRelief } from "../../graded-ground/prepareGroundRelief";
import type { IGroundRelief } from "../../graded-ground/IGroundRelief";
import type { ITerrainPad } from "./ITerrainPad";
import { readTerrainMargin } from "./readTerrainMargin";
import type { TerrainClearance } from "./TerrainClearance";
import { prepareTerrainClearance } from "./prepareTerrainClearance";

/**
 * Bind the ground as the pads leave it: the level of the first pad that holds a
 * point in its area or its margin, or else the relief. No verge is read, because
 * a path graded there would decide it anew.
 */
export function readTerrainHeight(
  relief: IAutoMovieHeightRule.IGraded["relief"],
  pads: readonly ITerrainPad[],
): (point: IAutoMoviePlanarPoint) => number {
  const ground: IGroundRelief = prepareGroundRelief(relief);
  const levels: readonly {
    readonly clear: TerrainClearance;
    readonly margin: number;
    readonly level: number;
  }[] = pads.map(({ source, areas, frame }: ITerrainPad) => ({
    clear: prepareTerrainClearance(areas.flatMap(({ pieces }) => pieces)),
    margin: readTerrainMargin(source.grade),
    level: frame.translation.y,
  }));
  return (point: IAutoMoviePlanarPoint): number =>
    levels.find(({ clear, margin }): boolean => !clear(point, margin))?.level ??
    ground.at(point.x, point.y).value;
}
