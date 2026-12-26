import type { IAutoMovieSolidCycle } from "../../geometry/solid/IAutoMovieSolidCycle";
import { placeInRing } from "../planar-outline/placeInRing";
import type { ISolidCyclePrepared } from "./ISolidCyclePrepared";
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
    // Both sides own their shared edge. On the periodic cover a hole
    // removes only a strictly interior image, an island keeps its rim too.
    const threshold: number = cycle.kind === "island" ? 0 : 1;
    let inside: boolean =
      w >= low && w <= high && placeInRing([u, w], cycle.chart) >= threshold;
    if (period !== undefined && period > 0)
      for (
        let k: number = 1;
        !inside && (w - k * period >= low || w + k * period <= high);
        k++
      ) {
        const down: number = w - k * period;
        const up: number = w + k * period;
        inside =
          (down >= low &&
            down <= high &&
            placeInRing([u, down], cycle.chart) >= threshold) ||
          (up >= low && up <= high && placeInRing([u, up], cycle.chart) >= threshold);
      }
    return cycle.kind === "island" ? inside : !inside;
  }
  // Grid rows revisit the same phases at different stations. Only the
  // crossing is invariant, never the result of the station comparison.
  const single: Map<number, number> | undefined =
    prepared === undefined
      ? undefined
      : (prepared.singleCrossings ??= new Map());
  const stored: number | undefined = single?.get(v);
  if (stored !== undefined)
    return cycle.kind === "start" ? stored <= u : stored >= u;
  let count: number = 0;
  let crossings: number = 0;
  let station: number = 0;
  for (const crossing of solidCycleWindingCrossings(
    cycle,
    v,
    period,
    prepared,
  )) {
    ++crossings;
    station = crossing.chordStation;
    if (
      cycle.kind === "start" ? crossing.chordStation <= u : crossing.chordStation >= u
    )
      count++;
  }
  // Keep memory linear in the prepared chart even for arbitrary queries.
  if (
    crossings === 1 &&
    single !== undefined &&
    single.size < cycle.chart.length
  )
    single.set(v, station);
  return count % 2 === 1;
}
