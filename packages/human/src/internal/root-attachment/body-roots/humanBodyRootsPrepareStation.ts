import type { IAutoMovieHumanBodyRoots } from "@automovie/interface";

import { humanBodyRootsWrap } from "./humanBodyRootsWrap";

/** Order a winding loop once for its station reads. */
export function humanBodyRootsPrepareStation(
  loop: IAutoMovieHumanBodyRoots.StationLoop,
): (t: number) => number {
  const twoPi: number = 2 * Math.PI;
  const n: number = loop.length;
  let phases: Float64Array = new Float64Array(n);
  let stations: Float64Array = new Float64Array(n);
  let isSorted: boolean = true;
  let prevPhase: number = -Infinity;
  for (let i: number = 0; i < n; ++i) {
    const point: readonly [number, number] = loop[i]!;
    const station: number = point[0];
    const phase: number = humanBodyRootsWrap(point[1]);
    phases[i] = phase;
    stations[i] = station;
    if (i > 0 && !(phase >= prevPhase)) isSorted = false;
    prevPhase = phase;
  }
  if (!isSorted) {
    const order: number[] = new Array<number>(n);
    for (let i: number = 0; i < n; ++i) order[i] = i;
    const unsortedPhases: Float64Array = phases;
    const unsortedStations: Float64Array = stations;
    order.sort(
      (a: number, b: number): number => unsortedPhases[a]! - unsortedPhases[b]!,
    );
    phases = new Float64Array(n);
    stations = new Float64Array(n);
    for (let i: number = 0; i < n; ++i) {
      const src: number = order[i]!;
      phases[i] = unsortedPhases[src]!;
      stations[i] = unsortedStations[src]!;
    }
  }
  const spans: Float64Array = new Float64Array(n);
  for (let k: number = 0; k < n; ++k) {
    const prev: number = k === 0 ? n - 1 : k - 1;
    let span: number = phases[k]! - phases[prev]!;
    if (span <= 0) span += twoPi;
    spans[k] = span;
  }
  const lastPhase: number = n > 0 ? phases[n - 1]! : NaN;

  return (t: number): number => {
    const x: number = humanBodyRootsWrap(t);
    let k: number = 0;
    if (x < lastPhase) {
      let lo: number = 0;
      let hi: number = n - 1;
      while (lo < hi) {
        const mid: number = (lo + hi) >>> 1;
        if (phases[mid]! <= x) lo = mid + 1;
        else hi = mid;
      }
      k = lo;
    }
    const prev: number = k === 0 ? n - 1 : k - 1;
    const aStation: number = stations[prev]!;
    const bStation: number = stations[k]!;
    const span: number = spans[k]!;
    let off: number = x - phases[prev]!;
    if (off < 0) off += twoPi;
    return aStation + (bStation - aStation) * (span > 0 ? off / span : 0);
  };
}
