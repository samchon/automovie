
import type { ISolidCyclePrepared } from "./ISolidCyclePrepared";
import type { ISolidCycleWindingCrossing } from "./ISolidCycleWindingCrossing";
import { solidCycleShift } from "./solidCycleShift";
import { solidCycleWindingEnd } from "./solidCycleWindingEnd";
import type { IAutoMovieSolidCycle } from "../../geometry/solid/IAutoMovieSolidCycle";

/** Find the stored segments that cross the query's phase ray. */
export function* solidCycleWindingCrossings(
  cycle: Pick<IAutoMovieSolidCycle.ICycle, "chart">,
  v: number,
  period: number | undefined,
  prepared?: ISolidCyclePrepared,
): Generator<ISolidCycleWindingCrossing, void> {
  const p: number = period ?? 2 * Math.PI;
  const n: number = cycle.chart.length;
  const ends: Float64Array | undefined = prepared?.ends;
  if (ends !== undefined && p > 0) {
    const bins = v >= -p && v <= p ? prepared?.candidates : undefined;
    const bin: number = bins ? bins.bucket(v) : 0;
    const first: number = bins ? bins.starts[bin]! : 0;
    const last: number = bins ? bins.starts[bin + 1]! : n;
    for (let i: number = first; i < last; ++i) {
      const k: number = bins ? bins.offsets[i]! : i * 6;
      const image: number = -Math.round((ends[k + 3]! - v) / p);
      const translation: number = image * p;
      const av: number = ends[k]! + translation;
      // Lift the original endpoint once. Re-adding to an already lifted
      // phase would change which side of the ray a seam vertex occupies.
      const bv: number = ends[k + 1]! + (ends[k + 2]! + image) * p;
      if (av > v === bv > v) continue;
      yield {
        index: k / 6,
        nativePhase: v - translation,
        chordStation: ends[k + 4]! + ((v - av) * ends[k + 5]!) / (bv - av),
      };
    }
    return;
  }
  for (let index: number = 0; index < n; index++) {
    const a = cycle.chart[index]!;
    const b = solidCycleWindingEnd(a, cycle.chart[(index + 1) % n]!, p);
    const reference: number = (a[1] + (b.v + b.turn * p)) / 2;
    let translation: number = 0;
    let bv: number;
    let w: number = v;
    // Move each segment to the query's cover so sub-ULP query phases
    // keep the two crossings adjacent to the closing vertex.
    if (p > 0) {
      const image: number = -Math.round((reference - v) / p);
      translation = image * p;
      bv = b.v + (b.turn + image) * p;
    } else {
      bv = b.v + b.turn * p;
      w = solidCycleShift(v, reference, p);
    }
    const av: number = a[1] + translation;
    if (av > w === bv > w) continue;
    yield {
      index,
      nativePhase: w - translation,
      chordStation: a[0] + ((w - av) * (b.u - a[0])) / (bv - av),
    };
  }
}
