import { AutoMovieEngineViewSection } from "@automovie/engine";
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
 *
 * @evidence contracts/common.md#principled-implementation Uses the retained sex-specific caliper regression only for a positive B:D prior, then the engine ellipse perimeter and its positive homogeneity to close the requested skin tape. The nipple-to-underbust and compressed-caliper-to-skin transfers remain explicit conventions.
 * @evidence contracts/common.md#clear-and-simple-design Owns this unknown underbust box only; explicit chest, waist and hip B/D stay in BodyBox. Section geometry and numerical length stay with the engine.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts Adds no coefficient, reference residual or person-specific correction. Nonpositive tape or predictions and a nonpositive computed perimeter throw a named failure instead of returning a substitute box.
 * @evidence contracts/common.md#meaningful-documentation Gives the retained regression provenance, units, separate wall/amplitude ownership, transfer assumptions and failure conditions; it does not claim a measured skin ellipse.
 * @evidence contracts/performance.md#efficient-algorithms Evaluates two lines and one four-quarter section perimeter per call; cost is the engine's bounded numerical length evaluation, independent of a whole Human mesh.
 * @evidence contracts/performance.md#reuse-equivalent-work Reuses the girth already measured by ViewSection.of to scale both dimensions, without running native quadrature twice. No repeated Human generation or mutable cache is used.
 * @evidence contracts/performance.md#bound-retention-and-release-resources Owns only local numeric/template values and the returned two-number box; no retained cache, task or external handle is acquired.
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
