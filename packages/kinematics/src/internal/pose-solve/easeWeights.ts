import type { IComfortPart } from "../motion-measuring/IComfortPart";
import type { IPoseEase } from "./IPoseEase";
import type { IPoseProblem } from "./IPoseProblem";

/**
 * Make one square of the cost of each unknown at a pose.
 *
 * With the cost `c` of the departure `u`, the comfort `K` and its slope `g`, the square has
 * the weight `c + g / (2 (q - m))`, which is that of a parabola from the value `m` of least
 * comfort through the slope here, and its least lies where that parabola and the departure
 * balance. So a step that reaches no row ends the slope `c u + g / 2` in a few rounds, also
 * for a comfort whose slope is made of straight pieces.
 *
 * @param values The value of each unknown that is a coordinate, in its own unit.
 */
export function easeWeights(
  freedoms: readonly IPoseProblem.IFreedom[],
  values: Float64Array,
  departure: Float64Array,
): IPoseEase {
  const weights: Float64Array = new Float64Array(freedoms.length);
  const offsets: Float64Array = new Float64Array(freedoms.length);
  const bends: Float64Array = new Float64Array(freedoms.length);
  let sum: number = 0;
  freedoms.forEach((
    { cost, comfort, scale }: IPoseProblem.IFreedom,
    unknown: number,
  ): void => {
    const away: number = departure[unknown]!;
    sum += cost * away * away;
    weights[unknown] = cost;
    offsets[unknown] = away;
    bends[unknown] = cost;
    if (comfort === null) return;

    const at: number = values[unknown]!;
    const { parts, best } = comfort;
    // At a value between two parts, each of them counts for half.
    const touching: readonly IComfortPart[] = parts.filter(({ least, most }) => at >= least && at <= most);
    const bend: number = touching.reduce((all: number, part) => all + part.bend, 0) / touching.length;
    const { origin, value, slope, bend: own } = touching[0]!;
    const x: number = at - origin;
    const steep: number = slope + 2 * own * x;
    sum += value + (slope + own * x) * x;
    const square: number = scale * scale;
    const extra: number = Math.abs(at - best) <= AT_BEST ? bend : Math.max(0, steep / (2 * (at - best)));
    weights[unknown] = cost + extra * square;
    offsets[unknown] = (cost * away + (steep * scale) / 2) / weights[unknown]!;
    bends[unknown] = cost + bend * square;
  });
  return { cost: sum, weights, offsets, bends };
}

/** Unit of a coordinate below which it stands at its value of least cost. */
const AT_BEST: number = 1e-9;
