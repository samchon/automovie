import type { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { sameHumanLoftPlacement } from "./sameHumanLoftPlacement";

type Projection = AutoMovieGeometryLoftAssembly.IProjection;
type Project = ReturnType<typeof AutoMovieGeometryLoftAssembly.prepareProjection>["project"];

/**
 * Continue a singular section from the two sides of the same ruling.
 *
 * A line through a pole can lose a complete interval when the incident
 * faces do not agree on the owner of the pole. Use only intervals with
 * the same ordered material transitions on both sides. The offset lines
 * supply seeds, never points of the skin. The field on the original
 * line must still demonstrate an outward crossing within the budget.
 */
export function projectHumanSection(
  project: Project,
  origin: AutoMovieVector3Tuple,
  axis: AutoMovieVector3Tuple,
  reach: number,
  tolerance: number,
): Projection & { readonly continuation?: number } {
  const [x, y, z] = axis;
  if (x === 0 && y === 0 && z === 0) return { boundaries: [], ambiguous: true };
  const section: Projection = project(origin, axis);
  if (!section.ambiguous || tolerance <= 0 || reach <= 0) return section;
  // Start perpendicular to the coordinate least aligned with the fibre.
  const first: AutoMovieVector3Tuple = Math.abs(x) <= Math.min(Math.abs(y), Math.abs(z))
    ? [0, z, -y] : Math.abs(y) <= Math.abs(z) ? [-z, 0, x] : [y, -x, 0];
  const second: AutoMovieVector3Tuple = [
    y * first[2] - z * first[1], z * first[0] - x * first[2], x * first[1] - y * first[0],
  ];
  const limit: number = reach + tolerance;
  const nearby = (offset: number, d: AutoMovieVector3Tuple): Projection => {
    const result: Projection = project([
      origin[0] + offset * d[0], origin[1] + offset * d[1], origin[2] + offset * d[2],
    ], axis);
    // Include the adjacent entries. They bound the air gap even when
    // the far wall is outside the displacement allowed for this rail.
    const walls = result.boundaries;
    let begin: number = 0;
    let end: number = walls.length;
    while (begin < end && walls[begin]!.t < -limit) ++begin;
    while (end > begin && walls[end - 1]!.t > limit) --end;
    return {
      ambiguous: result.ambiguous,
      boundaries: walls.slice(Math.max(0, begin - 1), end + 1),
    };
  };
  for (const direction of [first, second]) {
    const [dx, dy, dz] = direction;
    let offset: number = Math.min(tolerance, reach) / (2 * Math.sqrt(dx * dx + dy * dy + dz * dz));
    // A shallow exit travels farther along the line than the lateral
    // offset. Use the observed drift to reduce that offset before
    // rejecting an otherwise identical pair of incident intervals.
    for (let attempt: number = 0; attempt < 2; ++attempt) {
      const a: Projection = nearby(-offset, direction);
      if (a.ambiguous || !a.boundaries.length) break;
      const b: Projection = nearby(offset, direction);
      if (b.ambiguous || a.boundaries.length !== b.boundaries.length) break;
      let drift: number = 0;
      const agree: boolean = a.boundaries.every((wall, i) => {
        const other = b.boundaries[i]!;
        if (wall.exit !== other.exit || wall.cut !== other.cut || !sameHumanLoftPlacement(wall, other)) return false;
        if ((wall.t < -limit && other.t < -limit) || (wall.t > limit && other.t > limit)) return true;
        drift = Math.max(drift, Math.abs(wall.t - other.t));
        return true;
      });
      if (!agree) break;
      if (drift > 2 * tolerance) {
        offset *= tolerance / drift;
        continue;
      }
      const boundaries = a.boundaries.map((wall, i) => ({
        ...wall, t: (wall.t + b.boundaries[i]!.t) / 2,
      }));
      if (boundaries.some((wall) => wall.exit && Math.abs(wall.t) <= reach))
        return { boundaries, ambiguous: true, continuation: tolerance };
      break;
    }
  }
  return section;
}
