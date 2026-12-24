
import { solidCycleRemoved } from "./solidCycleRemoved";
import type { IAutoMovieSolidCycle } from "../../geometry/solid/IAutoMovieSolidCycle";

export function solidCyclePiece(
  cycle: Pick<
    IAutoMovieSolidCycle.ICycle,
    "kind" | "chart" | "exact" | "segments"
  >,
  k: number,
  reversed: boolean = false,
): IAutoMovieSolidCycle.IExactSegment | null {
  const found: IAutoMovieSolidCycle.IExactSegment | null =
    cycle.segments !== undefined
      ? (cycle.segments[k] ?? null)
      : cycle.exact !== undefined && cycle.exact.count === cycle.chart.length
        ? { exact: cycle.exact, sense: solidCycleRemoved(cycle) }
        : null;
  return found === null || !reversed
    ? found
    : { exact: found.exact, sense: -found.sense };
}
