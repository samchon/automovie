import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieStagingAnswer,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { ILevelGroup } from "./ILevelGroup";
import type { IMassSize } from "./IMassSize";
import { tellMass } from "./tellMass";

/**
 * Compare the angular momentum at the end with the one that is asked.
 *
 * @param turning At the end of the last phase, or `null` where nothing tells it.
 * @returns What could not be compared, and by how much it is missed.
 */
export function checkEndTurning(
  { phases, end }: Pick<ILevelGroup, "phases" | "end">,
  turning: Vector | null,
  size: IMassSize,
  tolerance: number,
): { readonly untested: readonly IAutoMovieStagingAnswer[]; readonly findings: readonly StagedFinding[] } {
  if (!end?.turning) return { untested: [], findings: [] };
  const { source: { interval, phase, mass }, index } = phases[phases.length -
    1]!;
  if (!turning)
    return {
      findings: [],
      untested: [{ interval: { start: interval.end, end: interval.end }, part: "turning", outcome: { type: "untested", missing: `The angular momentum at the end of phase ${phase}` }, worst: null }],
    };
  const away: number = V.distance(turning, end.turning);
  return {
    untested: [],
    findings: away <= tolerance * mass * (size.length / size.time) ? [] : [{ ...tellMass(
      "missed", away, "A flight that ends with the angular momentum that is asked",
      `The flight of phase ${phase} ends with an angular momentum that misses the asked one by ${away} kg m^2/s, and nothing in a flight can change it.`,
      "Ask for the angular momentum that the bodies have at the take-off.",
    ), segments: ["phases", index] }],
  };
}
