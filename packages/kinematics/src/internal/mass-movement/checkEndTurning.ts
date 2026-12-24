import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieStagingAnswer, IAutoMovieStagingResult, IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { ILevelGroup } from "./ILevelGroup";
import type { IMassSize } from "./IMassSize";
import { MASS_MOVEMENT } from "./MASS_MOVEMENT";
import { refuseMass } from "./refuseMass";

/**
 * Compare the angular momentum at the end with the one that is asked.
 *
 * @param turning At the end of the last phase, or `null` where nothing tells it.
 * @returns What could not be compared.
 */
export function checkEndTurning(
  { phases, end }: Pick<ILevelGroup, "phases" | "end">,
  turning: Vector | null,
  size: IMassSize,
  tolerance: number,
): IAutoMovieStagingResult<readonly IAutoMovieStagingAnswer[]> {
  if (!end?.turning) return { success: true, value: [] };
  const { interval, phase, mass } = phases[phases.length - 1]!.source;
  if (!turning)
    return { success: true, value: [{ interval: { start: interval.end, end: interval.end }, part: "turning", outcome: { type: "untested", missing: `The angular momentum at the end of phase ${phase}` }, worst: null }] };
  const away: number = V.distance(turning, end.turning);
  if (away <= tolerance * mass * (size.length / size.time)) return { success: true, value: [] };
  return refuseMass(MASS_MOVEMENT, "missed", away, "A flight that ends with the angular momentum that is asked", `The flight of phase ${phase} ends with an angular momentum that misses the asked one by ${away} kg m^2/s, and nothing in a flight can change it.`, "Ask for the angular momentum that the bodies have at the take-off.");
}
