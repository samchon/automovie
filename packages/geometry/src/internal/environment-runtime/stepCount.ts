import type { IAutoMovieEnvironmentSteps } from "@automovie/interface";

/**
 * Count the steps of a flight, as `planStairSizing` of pascalorg/editor d1a23f1
 * (`stair-sizing.ts`) does. A stated count stands, and otherwise the least count that
 * keeps the riser. Every limit that this count misses is told.
 *
 * @throws {RangeError} If no step of any height or going leads up the rise.
 */
export function stepCount(
  rise: number, steps: IAutoMovieEnvironmentSteps, run: number | undefined, tell: (
    reason: string,
  ) => void,
): number {
  const { minimumCount = 1, maximumCount = Infinity, minimumRiser = 0, maximumRiser = Infinity,
    minimumGoing = 0, maximumGoing = Infinity } = steps;
  const least: number = Math.ceil(rise / maximumRiser);
  const asked: number = steps.count ?? Math.max(minimumCount, least);
  const count: number = Math.min(0xffffffff, Math.max(1, Math.round(asked)));
  const riser: number = rise / count;
  // Riser quotient rise / count can overflow to Infinity.
  if (!(riser >
    0) || riser === Infinity)
    throw new RangeError(`No step leads up ${rise} m`);
  // The least count is compared, since a riser that came from it may round above its limit.
  if (count !== asked || count < minimumCount || count > maximumCount ||
    riser < minimumRiser || maximumRiser <= 0 || count < least)
    tell(`Infeasible stair count ${asked} or riser ${riser} m`);
  if (run !== undefined) {
    const going: number = run / count;
    // Going quotient run / count can overflow to Infinity.
    if (!(going >
      0) || going === Infinity)
      throw new RangeError(`No step reaches along ${run} m`);
    if (going < minimumGoing || going > maximumGoing)
      tell(`Infeasible stair going ${going} m`);
  }
  return count;
}
