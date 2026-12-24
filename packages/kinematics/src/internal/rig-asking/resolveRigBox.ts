import type { IRigBox } from "./IRigBox";

/** Share of the slack by which parts may still move when the end of a breach is no longer refined. */
const SHARE: number = 0.25;
const RADIAN: number = Math.PI / 180;

/**
 * Work out for each parameter by how much it changes when it moves no point of the
 * parts further than a quarter of the slack.
 *
 * @param reach Metres from any joint between both parts to the farthest of their points,
 *   at most.
 * @returns Infinity for a parameter that moves neither part.
 */
export function resolveRigBox(
  { rig, coordinates, parameters, still, steepest }: IRigBox,
  reach: number,
  slack: number,
): Float64Array {
  return Float64Array.from(parameters, (parameter) => {
    /** Change of each coordinate for one unit of the parameter, at most. */
    const rates: Float64Array = new Float64Array(still.length);
    rates[parameter] = 1;
    for (const [index, { coordinate, leaders }] of coordinates.rules.entries())
      rates[coordinate] = leaders.reduce((sum, leader, slot) => sum + steepest[index]![slot]! * rates[leader]!, 0);
    let speed: number = 0;
    for (const coordinate of coordinates.counted) {
      const { link, unit } = rig.coordinates[coordinate]!;
      if (link !== -1)
        speed += rates[coordinate]! * (unit === "deg" ? RADIAN * reach : 1);
    }
    return (SHARE * slack) / speed;
  });
}
