import type { IAutoMovieSolidCycle } from "@automovie/interface";

import type { ISolidCyclePrepared } from "./ISolidCyclePrepared";
import { solidCycleCrossed } from "./solidCycleCrossed";
import { solidCycleOn } from "./solidCycleOn";
import { solidCycleShift } from "./solidCycleShift";
import { solidCycleSpan } from "./solidCycleSpan";
import { solidCycleWindingEnd } from "./solidCycleWindingEnd";

/** Test a point against a cycle, with optional prepared invariants. */
export function solidCycleRead(
  cycle: Pick<IAutoMovieSolidCycle.ICycle, "kind" | "chart" | "along">,
  u: number,
  v: number,
  period: number | undefined,
  prepared?: ISolidCyclePrepared,
): boolean {
  const n: number = cycle.chart.length;
  if (cycle.kind === "hole" || cycle.kind === "island") {
    // The image nearest the span's middle first, then any other image of the point within the span (`span`).
    const [low, high]: [number, number] =
      prepared === undefined ? solidCycleSpan(cycle) : prepared.span!;
    const w: number = solidCycleShift(v, (low + high) / 2, period);
    let inside: boolean = solidCycleCrossed(cycle, u, w);
    if (period !== undefined && period > 0)
      for (
        let k: number = 1;
        !inside && (w - k * period >= low || w + k * period <= high);
        k++
      )
        inside =
          (w - k * period >= low && solidCycleCrossed(cycle, u, w - k * period)) ||
          (w + k * period <= high && solidCycleCrossed(cycle, u, w + k * period));
    return cycle.kind === "island" ? inside : !inside;
  }

  // A winding cycle: the parity of its crossings with the ray from the
  // point along the phase line toward the side the face keeps it from
  // (down the stations for a start cycle). Move each original segment to
  // the query's cover: shifting the query instead can round a negative
  // sub-ULP phase to the closing endpoint and lose both adjacent crossings.
  const p: number = period ?? 2 * Math.PI;
  let count: number = 0;
  for (let k: number = 0; k < n; k++) {
    const a: [number, number] = cycle.chart[k]!;
    const raw: [number, number] = cycle.chart[(k + 1) % n]!;
    const b: [number, number, number] =
      prepared === undefined
        ? solidCycleWindingEnd(a, raw, p)
        : prepared.ends![k]!;
    const turn: number = b[2];
    const end: number = b[1] + turn * p;
    const reference: number = (a[1] + end) / 2;
    let translation: number = 0;
    let bv: number = end;
    let w: number = v;
    if (p > 0) {
      const image: number = -Math.round((reference - v) / p);
      translation = image * p;
      bv = b[1] + (turn + image) * p;
    } else {
      // Preserve the legacy invalid-period result; this branch admits no new source.
      w = solidCycleShift(v, reference, p);
    }
    const av: number = a[1] + translation;
    if (av > w === bv > w) continue;

    // The crossing's station: on the exact curve when the segment samples it, since a face beside this one may end on that curve
    // itself (a port's band ends on the part's curved rail), and the chord between two vertices then stands off it by its sagitta,
    // a strip that belonged to neither face (0.03 mm on f1's arm under its armpit band). Otherwise the chord, the source start
    // coordinates keeping the original reached getter sequence.
    const curve: ((v: number) => number) | undefined = cycle.along;
    const x: number =
      curve !== undefined && (prepared?.on?.[k] ?? solidCycleOn(curve, a, raw))
        ? curve(w - translation)
        : a[0] +
          ((w - (a[1] + translation)) * (b[0] - a[0])) /
            (bv - (a[1] + translation));
    if (cycle.kind === "start" ? x <= u : x >= u) count++;
  }
  return count % 2 === 1;
}
