import type { IAutoMovieSolidCycle } from "@automovie/interface";

import type { ISolidCyclePrepared } from "./ISolidCyclePrepared";
import { solidCycleCrossed } from "./solidCycleCrossed";
import { solidCycleShift } from "./solidCycleShift";
import { solidCycleSpan } from "./solidCycleSpan";
import { solidCycleWindingCrossings } from "./solidCycleWindingCrossings";

/** Read a polygonal cycle, including winding cycles on a periodic face. */
export function solidCycleReadPolyline(
  cycle: Pick<IAutoMovieSolidCycle.ICycle, "kind" | "chart">,
  u: number,
  v: number,
  period: number | undefined,
  prepared?: ISolidCyclePrepared,
): boolean {
  if (cycle.kind === "hole" || cycle.kind === "island") {
    if (prepared?.uBounds !== undefined) {
      const [uLow, uHigh]: [number, number] = prepared.uBounds;
      if (uLow > uHigh) return cycle.kind === "island" ? false : true;
      const uPad: number =
        1e-9 * Math.max(1, Math.abs(uLow), Math.abs(uHigh));
      if (u < uLow - uPad || u > uHigh + uPad)
        return cycle.kind === "island" ? false : true;
    }
    const [low, high]: [number, number] =
      prepared?.span ?? solidCycleSpan(cycle);
    if (low > high) return cycle.kind === "island" ? false : true;
    const w: number = solidCycleShift(v, (low + high) / 2, period);
    let inside: boolean =
      w >= low && w < high ? solidCycleCrossed(cycle, u, w) : false;
    if (period !== undefined && period > 0)
      for (
        let k: number = 1;
        !inside && (w - k * period >= low || w + k * period < high);
        k++
      ) {
        const down: number = w - k * period;
        const up: number = w + k * period;
        inside =
          (down >= low && down < high && solidCycleCrossed(cycle, u, down)) ||
          (up >= low && up < high && solidCycleCrossed(cycle, u, up));
      }
    return cycle.kind === "island" ? inside : !inside;
  }
  let count: number = 0;
  for (const crossing of solidCycleWindingCrossings(cycle, v, period, prepared))
    if (cycle.kind === "start" ? crossing.chordStation <= u : crossing.chordStation >= u)
      count++;
  return count % 2 === 1;
}
