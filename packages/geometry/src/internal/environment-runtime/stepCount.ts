import type { IAutoMovieEnvironmentSteps } from "@automovie/interface";

import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";
import { statedRises } from "./statedRises";

/**
 * Count the steps of a flight, as `planStairSizing` of pascalorg/editor d1a23f1
 * (`stair-sizing.ts`) does. Stated steps and a stated count stand, and otherwise the
 * least count that keeps the riser. Every limit that the steps miss is told.
 *
 * @reference [Pascal Editor](https://github.com/pascalorg/editor): the count of a
 * stair's steps
 * @throws {RangeError} If no step of any height or going leads up the rise.
 */
export function stepCount(
  rise: number, steps: IAutoMovieEnvironmentSteps, run: number | undefined, tell: (
    reason: string,
  ) => void,
): number {
  const { minimumCount = 1, maximumCount = Infinity, minimumRiser = 0, maximumRiser = Infinity,
    minimumGoing = 0, maximumGoing = Infinity } = steps;
  const rises = statedRises(steps);
  if (steps.rises && !rises)
    tell("Every stated step needs a height above 0 m, so the steps are laid alike");
  const least: number = Math.ceil(rise / maximumRiser);
  const asked: number = rises?.length ??
    steps.count ??
    Math.max(minimumCount, least);
  const count: number = Math.min(0xffffffff, Math.max(1, Math.round(asked)));
  const riser: number = rise / count;
  // Riser quotient rise / count can overflow to Infinity.
  if (!(riser >
    0) || riser === Infinity)
    throw new RangeError(`No step leads up ${rise} m`);
  // The least count is compared, since a riser that came from it may round above its limit.
  if (count !== asked || count < minimumCount || count > maximumCount || maximumRiser <= 0 ||
    (!rises && (riser < minimumRiser || count < least)))
    tell(`Infeasible stair count ${asked} or riser ${riser} m`);
  if (rises) {
    const total: number = rises.reduce((sum, height) => sum + height, 0);
    const met: boolean = Math.abs(total - rise) <=
      placeWeldDistance([{ x: 0, y: 0, z: 0 }, { x: 0, y: rise, z: 0 }]);
    if (!met)
      tell(`The stated steps climb ${total} m and the flight ${rise} m, so each is stretched alike`);
    const stretch: number = met ? 1 : rise / total;
    for (
      const height of
      [Math.min(...rises) * stretch, Math.max(...rises) * stretch]
    )
      if (height < minimumRiser || height > maximumRiser)
        tell(`Infeasible riser ${height} m`);
  }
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
