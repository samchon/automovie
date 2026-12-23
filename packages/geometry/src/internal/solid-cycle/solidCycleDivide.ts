
import { solidCyclePiece } from "./solidCyclePiece";
import type { IAutoMovieSolidCycle } from "../../geometry/solid/IAutoMovieSolidCycle";

export function solidCycleDivide(
  cycle: IAutoMovieSolidCycle.ICycle,
  segment: number,
): void {
  if (cycle.segments === undefined) {
    const whole: IAutoMovieSolidCycle.IExactSegment | null = solidCyclePiece(
      cycle,
      segment,
    );
    if (whole === null) return;
    cycle.segments = cycle.chart.map(
      (): IAutoMovieSolidCycle.IExactSegment => whole,
    );
  }
  cycle.segments.splice(segment, 1, null, null);
}
