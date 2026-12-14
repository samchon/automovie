import type {
  IAutoMoviePatternCandidate,
  IAutoMoviePatternPoint,
  IAutoMovieSurfacePatternZone,
} from "@automovie/interface";

import { positive } from "../geometry-admission/positive";
import { moduleCorners } from "./moduleCorners";

/*
 * Judge one generated module and hand back the corners the judgment used.
 *
 * The reach check has to build the module's corners anyway, and the clipper
 * needs exactly those corners next, so they are returned rather than built a
 * second time in the innermost loop of the whole run.
 */
export function validateCandidate(
  zone: IAutoMovieSurfacePatternZone,
  candidate: IAutoMoviePatternCandidate,
  origin: IAutoMoviePatternPoint,
  seen: Set<string>,
): IAutoMoviePatternPoint[] {
  if (seen.has(candidate.id))
    throw new Error(
      `pattern zone "${zone.id}" module id "${candidate.id}" must be unique`,
    );
  seen.add(candidate.id);
  const label: string = `pattern module "${zone.id}/${candidate.id}"`;
  positive(candidate.size.u, `${label} size u`);
  positive(candidate.size.v, `${label} size v`);
  const corners: IAutoMoviePatternPoint[] = moduleCorners(candidate);
  for (const corner of corners)
    if (
      Math.abs(corner.u - origin.u) > zone.reach.u ||
      Math.abs(corner.v - origin.v) > zone.reach.v
    )
      throw new Error(
        `${label} reaches beyond the declared reach of its cell origin`,
      );
  return corners;
}
