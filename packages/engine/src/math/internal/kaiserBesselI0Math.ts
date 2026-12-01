// The rapid power-series recurrence covers the fixed Kaiser window arguments.
export function kaiserBesselI0Math(x: number): number {
  let sum: number = 1;
  let term: number = 1;
  for (let k: number = 1; term > sum * 1e-21; ++k) {
    term *= (x / (2 * k)) * (x / (2 * k));
    sum += term;
  }
  return sum;
}
