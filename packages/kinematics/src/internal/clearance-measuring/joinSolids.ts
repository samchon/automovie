import type { IAutoMovieStagingResult } from "@automovie/interface";
import type { AutoMoviePhysicsClearancePreparing } from "@automovie/physics";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { answerWith } from "../staged-answers/answerWith";

/** Put the prepared solids of bodies behind each other. A finding names the link by its number among all. */
export function joinSolids(
  parts: readonly IAutoMovieStagingResult<
    AutoMovieKinematicsClearanceMeasuring.IPrepared,
    AutoMovieKinematicsClearanceMeasuring.IPrepared
  >[],
  bodies: AutoMoviePhysicsClearancePreparing.IPrepared,
): IAutoMovieStagingResult<AutoMovieKinematicsClearanceMeasuring.IPrepared, AutoMovieKinematicsClearanceMeasuring.IPrepared> {
  let next: number = 0;
  const begins: readonly number[] = parts.map(({ value }): number => {
    const begin: number = next;
    next += value.bodies.links.length;
    return begin;
  });
  const placed = (one: StagedFinding, part: number): StagedFinding => {
    const [list, link, ...rest] = one.segments;
    return list === "links" && typeof link === "number"
      ? { ...one, segments: [list, begins[part]! + link, ...rest] }
      : one;
  };
  return answerWith(
    {
      bodies,
      first: Int32Array.from(
        parts,
        ({ value }, part) => begins[part]! + value.first[0]!,
      ),
      rules: parts.flatMap(({ value }) => value.rules),
    },
    [
      ...parts.flatMap((one, part) => (one.success ? [] : one.errors.map((
        finding,
      ) => placed(finding, part)))),
      ...parts.flatMap(({ warnings }, part) => (warnings ?? []).map((finding) => placed(finding, part))),
    ],
  );
}
