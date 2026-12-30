import { type AutoMovieGeometryLoftAssembly, AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { crossHumanLoft } from "./crossHumanLoft";
import { projectHumanSection } from "./projectHumanSection";

type Field = ReturnType<typeof AutoMovieGeometryLoftAssembly.prepareField> & {
  readonly project?: ReturnType<typeof AutoMovieGeometryLoftAssembly.prepareProjection>["project"];
};

/**
 * Check a proposed transverse chord against the actual ordered skin.
 * A short diagonal can still span a slot. Its midpoint must reach the
 * same outward sheet without crossing an intervening entry. Reserve
 * the root solver's share of the drawing tolerance at both endpoints.
 */
export function admitHumanJoinEdge(
  field: Field,
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
  normal: AutoMovieVector3Tuple,
  owner: string | undefined,
  lining: ReadonlySet<string>,
  accuracy: number,
  tolerance: number,
  participants?: ReadonlySet<string>,
): boolean {
  const length: number = AutoMovieGeometryMath.hypot(...normal);
  if (length === 0) return false;
  const axis: AutoMovieVector3Tuple = [normal[0] / length, normal[1] / length, normal[2] / length];
  const centre: AutoMovieVector3Tuple = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const reach: number = accuracy - tolerance;
  const section = field.project && projectHumanSection(field.project, centre, axis, reach, tolerance);
  const hit = crossHumanLoft(field, centre, axis, reach, tolerance, section, owner, lining, participants);
  return hit.resolved;
}
