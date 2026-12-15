/** Golden-section contraction ratio. */
const GOLDEN: number = (Math.sqrt(5) - 1) / 2;

/**
 * Minimize the squared bed mismatch plus the squared axial roll prior.
 * Return the local correction in radians and its objective value.
 */
export function minimizeHumanNailRoll(
  turn: (angle: number) => number,
  roll: number,
  spread: number,
  error: number,
): [number, number] {
  const from: number = -Math.PI / 2 - roll;
  const to: number = Math.PI / 2 - roll;
  const sampled: Float64Array = new Float64Array(49).fill(NaN);

  function cost(by: number): number {
    return (turn(by) / error) ** 2 + ((roll + by) / spread) ** 2;
  }

  function grid(n: number): number {
    return from + ((to - from) * n) / 48;
  }

  function sample(n: number): number {
    const value: number = sampled[n]!;
    if (!Number.isNaN(value)) return value;
    const result: number = cost(grid(n));
    sampled[n] = result;
    return result;
  }

  let fewest: number = Infinity;
  let angle: number = 0;
  let winner: number = 49;
  // Search outward from zero absolute roll. The nonnegative mismatch
  // cannot offset the minimum prior penalty anywhere in a bracket.
  for (let i: number = 0; i <= 48; ++i) {
    const n: number = i % 2 === 0 ? 24 + i / 2 : 24 - (i + 1) / 2;
    let shy: number = Math.max(from, grid(n - 1));
    let past: number = Math.min(to, grid(n + 1));
    const nearest: number = Math.max(shy, Math.min(-roll, past));
    if (((roll + nearest) / spread) ** 2 > fewest) continue;
    const here: number = sample(n);
    if ((n > 0 && sample(n - 1) < here) || (n < 48 && sample(n + 1) < here))
      continue;
    let inner: number = past - (past - shy) * GOLDEN;
    let outer: number = shy + (past - shy) * GOLDEN;
    let fInner: number = cost(inner);
    let fOuter: number = cost(outer);
    for (let k: number = 0; k < 40; ++k) {
      if (fInner < fOuter) {
        past = outer;
        outer = inner;
        fOuter = fInner;
        inner = past - (past - shy) * GOLDEN;
        if (k + 1 < 40) fInner = cost(inner);
      } else {
        shy = inner;
        inner = outer;
        fInner = fOuter;
        outer = shy + (past - shy) * GOLDEN;
        if (k + 1 < 40) fOuter = cost(outer);
      }
    }
    const midAngle: number = (shy + past) / 2;
    const found: number = cost(midAngle);
    // Equal costs keep the first bracket in the original ascending scan.
    if (found < fewest || (found === fewest && n < winner && winner < 49)) {
      fewest = found;
      angle = midAngle;
      winner = n;
    }
  }
  return [angle, fewest];
}
