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
  const first = new Int32Array(parts.length);
  const rules: (readonly AutoMovieKinematicsClearanceMeasuring.IRule[])[] = [];
  const findings: StagedFinding[] = [];
  const warnings: StagedFinding[] = [];
  let offset = 0;
  const placed = (one: StagedFinding): StagedFinding => {
    const [list, link, ...rest] = one.segments;
    return list === "links" && typeof link === "number" && offset !== 0
      ? { ...one, segments: [list, offset + link, ...rest] }
      : one;
  };
  for (let index = 0; index < parts.length; ++index) {
    const part = parts[index]!;
    const { value } = part;
    first[index] = offset + value.first[0]!;
    for (const rule of value.rules) rules.push(rule);
    if (!part.success) for (const error of part.errors) findings.push(placed(error));
    if (part.warnings) for (const warning of part.warnings) warnings.push(placed(warning));
    offset += value.bodies.links.length;
  }
  const value = { bodies, first, rules };
  if (!findings.length && !warnings.length) return { success: true, value };
  for (const warning of warnings) findings.push(warning);
  return answerWith(value, findings);
}
