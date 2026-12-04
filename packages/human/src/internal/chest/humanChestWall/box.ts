import { AutoMovieEngineViewSection } from "@automovie/engine";
import type { IAutoMovieHumanBodyMeasures, IAutoMovieHumanChestWall } from "@automovie/interface";
import { AutoMovieHumanSex } from "../../../typings/AutoMovieHumanSex";

import { LINES } from "./LINES";

export function box(
  measures: IAutoMovieHumanBodyMeasures,
  girth: number,
): IAutoMovieHumanChestWall.IBoxResult {
  const wall: IAutoMovieHumanChestWall.IWall =
    LINES[measures.sex === AutoMovieHumanSex.Female ? 0 : 1];
  const breadth: number = wall.breadth.a + wall.breadth.b * girth;
  const depth: number = wall.depth.a + wall.depth.b * girth;
  if (breadth <= 0 || depth <= 0 || girth <= 0)
    throw new Error(
      "Chest-wall template needs positive tape and compressed-caliper predictions",
    );
  const perimeter: number = AutoMovieEngineViewSection.of(
    { extents: [depth / 2, breadth / 2, depth / 2, breadth / 2] },
    [
      AutoMovieEngineViewSection.ELLIPSE,
      AutoMovieEngineViewSection.ELLIPSE,
      AutoMovieEngineViewSection.ELLIPSE,
      AutoMovieEngineViewSection.ELLIPSE,
    ],
  ).girth;
  // A quadrature that admits no finite length measures Infinity.
  if (perimeter === Infinity)
    throw new Error("Chest-wall ellipse has no admitted perimeter");
  const scale: number = girth / perimeter;
  return { breadth: breadth * scale, depth: depth * scale };
}
