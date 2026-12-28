import type { IAutoMovieModelLimit, IAutoMoviePartAssembly } from "@automovie/interface";

import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { countLimit } from "../authored-measures/countLimit";

/**
 * Let the compiler check the authored counts of an assembly, each once and as it was stated.
 *
 * One use of the assembly carries them, which stands whatever the counts are.
 *
 * @param assembly The assembly, already built from what `builtCount` leaves of each count.
 * @param family The object, which names the counts in a finding.
 * @param counts Each count by the name of its input, with the fewest and the most that the
 *   object can have and why. Without `most` it has as many as an assembly holds.
 * @param on The use that carries them; the assembly's base when absent.
 */
export function statedCounts(
  assembly: IAutoMoviePartAssembly,
  family: string,
  counts: Readonly<Record<string, {
    readonly count: number;
    readonly least: number;
    readonly most?: number;
    readonly reason: string;
  }>>,
  on: string = assembly.base,
): IAutoMoviePartAssembly {
  const units: Record<string, ""> = {};
  const fixed: Record<string, number> = {};
  const limits: Record<string, IAutoMovieModelLimit<string>> = {};
  for (const [name, { count, least, most, reason }] of Object.entries(counts)) {
    units[name] = "";
    fixed[name] = count;
    limits[name] = countLimit(least, reason, most ?? MOST_COPIES);
  }
  return {
    ...assembly,
    uses: {
      ...assembly.uses,
      [on]: { ...assembly.uses[on]!, draw: { family, units, fixed, limits } },
    },
  };
}
