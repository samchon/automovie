import { AutoMovieGeometryViewSection } from "@automovie/geometry";
import type {
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanChestWall,
} from "@automovie/interface";

import { AutoMovieHumanSex } from "../../../typings/AutoMovieHumanSex";
import { HUMAN_CHEST_WALL_LINES } from "./HUMAN_CHEST_WALL_LINES";

/**
 * The chest wall's box at a girth.
 *
 * @param measures A person's resolved measures, for the sex.
 * @param girth The level's taut-tape girth, mm (the underbust girth at the fold).
 * @returns Skin-template breadth and depth, mm, retaining the compressed-caliper ratio and closing the ellipse tape. This is a construction convention, not a measured skin section.
 */
export function humanChestWallBox(
  measures: IAutoMovieHumanBodyMeasures,
  girth: number,
): IAutoMovieHumanChestWall.IBoxResult {
  const wall: IAutoMovieHumanChestWall.IWall =
    HUMAN_CHEST_WALL_LINES[measures.sex === AutoMovieHumanSex.Female ? 0 : 1];
  const breadth: number = wall.breadth.a + wall.breadth.b * girth;
  const depth: number = wall.depth.a + wall.depth.b * girth;
  if (breadth <= 0 || depth <= 0 || girth <= 0)
    throw new Error(
      "Chest-wall template needs positive tape and compressed-caliper predictions",
    );
  const perimeter: number = AutoMovieGeometryViewSection.of(
    { extents: [depth / 2, breadth / 2, depth / 2, breadth / 2] },
    [
      AutoMovieGeometryViewSection.ELLIPSE,
      AutoMovieGeometryViewSection.ELLIPSE,
      AutoMovieGeometryViewSection.ELLIPSE,
      AutoMovieGeometryViewSection.ELLIPSE,
    ],
  ).girth;
  // A quadrature that admits no finite length measures Infinity.
  if (perimeter === Infinity)
    throw new Error("Chest-wall ellipse has no admitted perimeter");
  const scale: number = girth / perimeter;
  return { breadth: breadth * scale, depth: depth * scale };
}
