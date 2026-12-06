import type { IAutoMovieDrawingPoint, IAutoMovieDrawingRegion, IAutoMovieSectionDrawingSpaces } from "@automovie/interface";

import type { ISectionDrawingSpacesSection } from "./ISectionDrawingSpacesSection";
import { compareCodeUnits } from "../text-order/compareCodeUnits";
import { drawingCellSection } from "./drawingCellSection";
import { drawingPolygonArea } from "../drawing-triangles/drawingPolygonArea";
import { roundDrawingPoint } from "../drawing-rounding/roundDrawingPoint";
import { roundDrawingScalar } from "../drawing-rounding/roundDrawingScalar";
import { spaceFinishes } from "./spaceFinishes";

export function sectionDrawingSpaces(
  props: IAutoMovieSectionDrawingSpaces.IProps,
): IAutoMovieSectionDrawingSpaces.IResult {
  const { environment, frame, design, spaces } = props;
  const finishes: Map<string, string | null> = spaceFinishes(
    environment,
    design,
  );
  const regions: IAutoMovieDrawingRegion[] = [];
  const faceted: string[] = [];
  let shelled: number = 0;
  let unbounded: number = 0;
  for (const space of environment.spaces) {
    if (spaces !== null && !spaces.has(space.id)) continue;
    if (space.fidelity === "faceted") faceted.push(space.id);
    if (space.shell !== undefined) {
      ++shelled;
      continue;
    }
    for (const cell of space.cells) {
      const section: ISectionDrawingSpacesSection = drawingCellSection(
        frame,
        cell.planes,
      );
      if (section.bounded === false) {
        ++unbounded;
        continue;
      }
      if (section.polygon.length < 3) continue;
      const polygon: IAutoMovieDrawingPoint[] =
        section.polygon.map(roundDrawingPoint);
      regions.push({
        space: space.id,
        cell: cell.id,
        kind: space.kind,
        polygon,
        area: roundDrawingScalar(
          drawingPolygonArea(polygon),
        ),
        finish: finishes.get(space.id) ?? null,
      });
    }
  }
  regions.sort(
    (left: IAutoMovieDrawingRegion, right: IAutoMovieDrawingRegion): number =>
      compareCodeUnits(left.space, right.space) ||
      compareCodeUnits(left.cell, right.cell),
  );
  return {
    regions,
    faceted: faceted.sort(
      compareCodeUnits,
    ),
    shelled,
    unbounded,
  };
}
