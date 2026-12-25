import type { IAutoMovieSolidCycle } from "../../geometry/solid/IAutoMovieSolidCycle";
import { segmentShare } from "../segment-geometry/segmentShare";
import { solidCycleShift } from "./solidCycleShift";
import { hypotBinary64 } from "../binary64/binary64Operations";

export function solidCycleFoot(
  cycle: Pick<IAutoMovieSolidCycle.ICycle, "chart">,
  u: number,
  v: number,
  period: number | undefined,
): IAutoMovieSolidCycle.IFoot {
  const n: number = cycle.chart.length;
  let best: IAutoMovieSolidCycle.IFoot = {
    segment: 0,
    share: 0,
    distance: Infinity,
  };
  for (let k: number = 0; k < n; k++) {
    const a: [number, number] = cycle.chart[k]!;
    const b: [number, number] = cycle.chart[(k + 1) % n]!;
    const bv: number = k + 1 < n ? b[1] : solidCycleShift(b[1], a[1], period);
    const w: number = solidCycleShift(v, a[1], period);
    const dx: number = b[0] - a[0];
    const dy: number = bv - a[1];
    const s: number = segmentShare(
      (u - a[0]) * dx + (w - a[1]) * dy,
      dx * dx + dy * dy,
    );
    const d: number = hypotBinary64(u - a[0] - s * dx, w - a[1] - s * dy);
    if (d < best.distance) best = { segment: k, share: s, distance: d };
  }
  return best;
}
