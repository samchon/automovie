
import { measureTuplePlanarArea } from "../planar-area/measureTuplePlanarArea";
import type { IAutoMovieSolidCycle } from "../../geometry/solid/IAutoMovieSolidCycle";

/**
 * Read the removed side of a cycle's directed chords as its owner built it.
 *
 * See `IAutoMovieSolidCycle.IExactSegment.sense`: a hole removes its inside
 * (left of its chords when its signed area is positive), an island the
 * outside; a start cycle removes the stations below it (left of chords of
 * rising phase), an end cycle those above.
 */
export function solidCycleRemoved(
  cycle: Pick<IAutoMovieSolidCycle.ICycle, "kind" | "chart">,
): number {
  const n: number = cycle.chart.length;
  if (cycle.kind === "start" || cycle.kind === "end")
    return (
      Math.sign(cycle.chart[n - 1]![1] - cycle.chart[0]![1]) *
      (cycle.kind === "start" ? 1 : -1)
    );
  return (
    Math.sign(measureTuplePlanarArea(cycle.chart)) *
    (cycle.kind === "hole" ? 1 : -1)
  );
}
