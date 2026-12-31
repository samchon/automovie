import type { ILineStanding } from "./ILineStanding";
import type { IMechanismMove } from "./IMechanismMove";
import type { IRouteRates } from "./IRouteRates";
import { bowOf } from "./bowOf";
import { distanceBow } from "./distanceBow";
import { routeRates } from "./routeRates";

/**
 * Bound how far the length of a tight line leaves a straight one over a quarter of a way, metres.
 *
 * A point holds the line, so the stretches between two points add up. Where the route over the
 * bodies between them is not known to be kept on the whole way, both halves are asked, and so on.
 *
 * @returns The bound, or `null` where a jump of the length cannot be ruled out.
 */
export function lineBow(
  stops: readonly ILineStanding[], from: IMechanismMove.Travels, to: IMechanismMove.Travels,
): number | null {
  let bow: number = 0;
  let start: number = 0;
  for (let i: number = 1; i < stops.length; ++i) {
    if (stops[i]!.round) continue;
    if (i === start + 1) bow += distanceBow(stops[start]!, stops[i]!, from, to);
    else {
      const run: readonly ILineStanding[] = stops.slice(start, i + 1);
      const { kept, speed, change }: IRouteRates = routeRates(run, from, to);
      if (!kept && !isKept(run, from, to, HALVINGS)) return null;
      bow += bowOf(speed, change);
    }
    start = i;
  }
  return bow;
}

/** Whether the route is kept in both halves of a way. */
function isKept(
  run: readonly ILineStanding[], from: IMechanismMove.Travels, to: IMechanismMove.Travels, halvings: number,
): boolean {
  if (halvings === 0) return false;
  const middle: IMechanismMove.Travels = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
  return ([[from, middle], [middle, to]] as const).every(([a, b]) =>
    routeRates(run, a, b).kept || isKept(run, a, b, halvings - 1));
}

/** Halvings after which a route counts as unknown. The search stops at the first piece that fails. */
const HALVINGS: number = 6;
