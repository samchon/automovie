import { type AutoMovieGeometryLoftAssembly, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanJoinSections } from "./IHumanJoinSections";
import { crossHumanLoft } from "./crossHumanLoft";
import { sameHumanLoftPlacement } from "./sameHumanLoftPlacement";

/**
 * Correct one nominated transition on the original line. Place the
 * origin on the hard boundary and turn the coordinate out of the
 * material, including at the far edge of a gap. Keep the neighbouring
 * transitions as guards on the rounded solution.
 */
export function resolveHumanSectionWall(
  sections: IHumanJoinSections, projection: AutoMovieGeometryLoftAssembly.IProjection,
  index: number, origin: AutoMovieVector3Tuple, axis: AutoMovieVector3Tuple, reach: number,
) {
  const walls = projection.boundaries;
  const wall = walls[index];
  if (!wall) return undefined;
  const sign = wall.exit ? 1 : -1;
  const boundaries: Array<AutoMovieGeometryLoftAssembly.IProjection["boundaries"][number]> = [];
  for (let i = -1; i <= 1; ++i) {
    const neighbour = walls[index + i * sign];
    if (neighbour) boundaries.push({
      ...neighbour, exit: neighbour.exit === wall.exit, t: sign * (neighbour.t - wall.t),
    });
  }
  const start = AutoMovieGeometrySolidVector.add(origin, AutoMovieGeometrySolidVector.scale(axis, wall.t));
  const landed = crossHumanLoft(
    sections.field, start, sign > 0 ? axis : AutoMovieGeometrySolidVector.scale(axis, -1),
    Math.max(sections.accuracyMm, reach), sections.accuracyMm,
    { ambiguous: projection.ambiguous, boundaries }, wall.part, wall.cut ? new Set([wall.part]) : undefined,
  );
  if (!landed.resolved || (wall.cut && !sameHumanLoftPlacement(wall, landed.reading))) return undefined;
  return {
    point: landed.point, part: landed.reading.part, source: wall.part, reading: landed.reading,
    t: AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(landed.point, origin), axis),
  };
}
