import type { IAutoMovieHumanBodyRoots } from "@automovie/interface";

/** Bind a root loop's phase centre and station range for cell queries. */
export function humanBodyRootsPrepareInside(
  loop: IAutoMovieHumanBodyRoots.InsideLoop,
): (s: number, t: number) => boolean {
  const n: number = loop.length;
  if (n === 0) return (): boolean => false;
  const twoPi: number = 2 * Math.PI;
  const stations: Float64Array = new Float64Array(n);
  const phases: Float64Array = new Float64Array(n);
  let low: number = Infinity;
  let high: number = -Infinity;
  let phaseLow: number = Infinity;
  let phaseHigh: number = -Infinity;
  let sum: number = 0;
  for (let i: number = 0; i < n; ++i) {
    const point: readonly [number, number] = loop[i]!;
    const station: number = point[0];
    const phase: number = point[1];
    stations[i] = station;
    phases[i] = phase;
    low = Math.min(low, station);
    high = Math.max(high, station);
    phaseLow = Math.min(phaseLow, phase);
    phaseHigh = Math.max(phaseHigh, phase);
    sum += phase;
  }
  const centre: number = sum / n;
  const phasePad: number = (phaseHigh - phaseLow) * 1e-12 + 1e-12;
  const safePhaseLow: number = phaseLow - phasePad;
  const safePhaseHigh: number = phaseHigh + phasePad;
  return (s: number, t: number): boolean => {
    if (s >= high || s < low) return false;
    const phase: number =
      t + twoPi * Math.round((centre - t) / twoPi);
    if (phase < safePhaseLow || phase > safePhaseHigh) return false;
    let crossings: boolean = false;
    for (let i: number = 0, j: number = n - 1; i < n; j = i++) {
      const aStation: number = stations[i]!;
      const bStation: number = stations[j]!;
      if (aStation > s !== bStation > s) {
        const aPhase: number = phases[i]!;
        const bPhase: number = phases[j]!;
        if (
          phase <
          ((bPhase - aPhase) * (s - aStation)) / (bStation - aStation) + aPhase
        )
          crossings = !crossings;
      }
    }
    return crossings;
  };
}
