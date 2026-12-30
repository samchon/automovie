import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanJoinSections } from "./IHumanJoinSections";
import { projectHumanSection } from "./projectHumanSection";
import { resolveHumanSectionWall } from "./resolveHumanSectionWall";

/**
 * Read the exposed end of the interval containing a section centre.
 *
 * A shaft or cheek can face another part across a very narrow gap. Stop
 * at the first exit even when another wall is closer to the guide point.
 * From inside a cavity the first entry must belong to its own cutter.
 * Resolve rounding and singular fibres on the same field as the contourer.
 */
export function readHumanJoinWall(
  sections: IHumanJoinSections,
  centre: AutoMovieVector3Tuple,
  point: AutoMovieVector3Tuple,
  cavity?: string,
) {
  const delta = cavity === undefined ? V.sub(point, centre) : V.sub(centre, point);
  const direction: AutoMovieVector3Tuple | null = V.unit(delta);
  if (!direction) return undefined;
  const reach = V.norm(delta);
  const projection = projectHumanSection(sections.field.project, centre, direction, reach, sections.accuracyMm);
  const index = cavity === undefined ? projection.boundaries.findIndex(({ t }) => t >= 0)
    : projection.boundaries.findLastIndex(({ t }) => t <= 0);
  const wall = projection.boundaries[index];
  if (!wall?.exit || (cavity === undefined ? wall.cut : !wall.cut || wall.part !== cavity)) return undefined;
  const hit = resolveHumanSectionWall(sections, projection, index, centre, direction, reach);
  if (!hit || (cavity === undefined ? hit.t < 0 : hit.t > 0)) return undefined;
  return hit;
}
