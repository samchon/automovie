/**
 * Rates at the keys of one number with the least integral of the squared acceleration,
 * among those with which no piece runs back.
 *
 * Between two keys the curve is a cubic. A rate from 0 to 3 times the smaller of both
 * slopes beside it keeps a cubic from running back, and it is 0 where the number turns.
 * The unconstrained optimality equations form a strictly diagonally dominant symmetric
 * positive-definite tridiagonal system; each contiguous block of free keys is solved
 * directly with the Thomas algorithm and a primal-dual active set for the box bounds.
 *
 * @param seconds Seconds of the keys, strictly rising.
 * @param stated The rate at each key, or `null` where it is open. Both ends are stated.
 * @reference [M. Hintermuller, K. Ito and K. Kunisch, The Primal-Dual Active Set Strategy as a Semismooth Newton Method, SIAM J. Optim. 13(3):865-888 (2002)](https://doi.org/10.1137/S1052623401383558): active-set projection on strictly diagonally dominant tridiagonal box-constrained QPs.
 */
export function keyedRates(
  seconds: readonly number[],
  values: readonly number[],
  stated: readonly (number | null)[],
): number[] {
  const n: number = seconds.length;
  const rates: number[] = new Array<number>(n);
  if (n <= 2) {
    for (let k: number = 0; k < n; ++k) rates[k] = stated[k] ?? 0;
    return rates;
  }

  let hasOpen: boolean = false;
  for (let k: number = 1; k < n - 1; ++k) {
    if (stated[k] === null) {
      hasOpen = true;
      break;
    }
  }
  if (!hasOpen) {
    rates[0] = stated[0] ?? 0;
    for (let k: number = 1; k < n - 1; ++k) rates[k] = stated[k]!;
    rates[n - 1] = stated[n - 1] ?? 0;
    return rates;
  }

  const m: number = n - 1;
  const invH: Float64Array = new Float64Array(m);
  const slopes: Float64Array = new Float64Array(m);
  for (let i: number = 0; i < m; ++i) {
    const h: number = seconds[i + 1]! - seconds[i]!;
    const inv: number = 1 / h;
    invH[i] = inv;
    slopes[i] = (values[i + 1]! - values[i]!) * inv;
  }

  const low: Float64Array = new Float64Array(n);
  const high: Float64Array = new Float64Array(n);
  // 0 = free, 1 = fixed (stated or turning point)
  const fixed: Uint8Array = new Uint8Array(n);
  rates[0] = stated[0] ?? 0;
  fixed[0] = 1;
  rates[n - 1] = stated[n - 1] ?? 0;
  fixed[n - 1] = 1;

  let hasFree: boolean = false;
  for (let k: number = 1; k < n - 1; ++k) {
    const given: number | null = stated[k]!;
    if (given !== null) {
      rates[k] = given;
      low[k] = given;
      high[k] = given;
      fixed[k] = 1;
      continue;
    }
    const into: number = slopes[k - 1]!;
    const out: number = slopes[k]!;
    if (into * out <= 0) {
      rates[k] = 0;
      low[k] = 0;
      high[k] = 0;
      fixed[k] = 1;
      continue;
    }
    const sign: number = into > 0 ? 1 : -1;
    const cap: number = 3 * Math.min(sign * into, sign * out);
    low[k] = sign > 0 ? 0 : -cap;
    high[k] = sign > 0 ? cap : 0;
    rates[k] = 0;
    fixed[k] = 0;
    hasFree = true;
  }
  if (!hasFree) return rates;

  let cPrime: Float64Array | undefined;
  let dPrime: Float64Array | undefined;
  // Active set state within a free block: 0 = free, -1 = lower bound, 1 = upper bound.
  let clamp: Int8Array | undefined;

  // Solve each contiguous free block independently.
  let k: number = 1;
  while (k < n - 1) {
    if (fixed[k] !== 0) {
      ++k;
      continue;
    }
    const start: number = k;
    while (k < n - 1 && fixed[k] === 0) ++k;
    const end: number = k - 1;
    const len: number = end - start + 1;
    // With both neighbours fixed, the first elimination gives the whole solution
    // if it lies in the box. Keep the same rounding as the forward substitution.
    if (len === 1) {
      const l: number = invH[start - 1]!;
      const u: number = invH[start]!;
      let rhs: number = 3 * (slopes[start - 1]! * l + slopes[start]! * u);
      rhs -= l * rates[start - 1]!;
      rhs -= u * rates[start + 1]!;
      const rate: number = rhs * (1 / (2 * (l + u)));
      if (rate >= low[start]! && rate <= high[start]!) {
        rates[start] = rate;
        continue;
      }
    }
    cPrime ??= new Float64Array(n);
    dPrime ??= new Float64Array(n);
    clamp ??= new Int8Array(n);
    for (let i: number = start; i <= end; ++i) clamp[i] = 0;

    const maxActive: number = 2 * len + 4;
    let converged: boolean = false;
    for (let iter: number = 0; iter < maxActive; ++iter) {
      // Solve every contiguous sub-block of currently unclamped keys by Thomas algorithm.
      let sub: number = start;
      while (sub <= end) {
        if (clamp[sub] !== 0) {
          rates[sub] = clamp[sub]! < 0 ? low[sub]! : high[sub]!;
          ++sub;
          continue;
        }
        const s0: number = sub;
        while (sub <= end && clamp[sub] === 0) ++sub;
        const s1: number = sub - 1;
        // Forward elimination on [s0..s1].
        let prevC: number = 0;
        let prevD: number = 0;
        for (let i: number = s0; i <= s1; ++i) {
          const l: number = invH[i - 1]!;
          const u: number = invH[i]!;
          const diag: number = 2 * (l + u);
          let rhs: number = 3 * (slopes[i - 1]! * l + slopes[i]! * u);
          if (i === s0) {
            rhs -= l * rates[i - 1]!;
          }
          if (i === s1) {
            rhs -= u * rates[i + 1]!;
          }
          if (i === s0) {
            const invDiag: number = 1 / diag;
            prevC = i < s1 ? u * invDiag : 0;
            prevD = rhs * invDiag;
          } else {
            const invDenom: number = 1 / (diag - l * prevC);
            prevC = i < s1 ? u * invDenom : 0;
            prevD = (rhs - l * prevD) * invDenom;
          }
          cPrime[i] = prevC;
          dPrime[i] = prevD;
        }
        // Back substitution.
        rates[s1] = dPrime[s1]!;
        for (let i: number = s1 - 1; i >= s0; --i)
          rates[i] = dPrime[i]! - cPrime[i]! * rates[i + 1]!;
      }

      // Check primal feasibility and dual KKT sign for active constraints.
      let changed: boolean = false;
      for (let i: number = start; i <= end; ++i) {
        const state: number = clamp[i]!;
        if (state === 0) {
          const r: number = rates[i]!;
          if (r < low[i]!) {
            clamp[i] = -1;
            rates[i] = low[i]!;
            changed = true;
          } else if (r > high[i]!) {
            clamp[i] = 1;
            rates[i] = high[i]!;
            changed = true;
          }
        } else {
          const l: number = invH[i - 1]!;
          const u: number = invH[i]!;
          const diag: number = 2 * (l + u);
          const rhs: number = 3 * (slopes[i - 1]! * l + slopes[i]! * u);
          const grad: number =
            l * rates[i - 1]! + diag * rates[i]! + u * rates[i + 1]! - rhs;
          const boundMag: number = Math.max(
            Math.abs(low[i]!),
            Math.abs(high[i]!),
          );
          const dualTol: number =
            DUAL_TOLERANCE * Math.max(1, Math.abs(rhs), diag * boundMag);
          if (state < 0 && grad < -dualTol) {
            clamp[i] = 0;
            changed = true;
          } else if (state > 0 && grad > dualTol) {
            clamp[i] = 0;
            changed = true;
          }
        }
      }
      if (!changed) {
        converged = true;
        break;
      }
    }

    if (!converged) {
      // Safeguard projected Gauss-Seidel fallback if an active set ever cycles.
      let maxMag: number = 0;
      for (let i: number = start - 1; i <= end; ++i) {
        const s: number = Math.abs(slopes[i]!);
        if (s > maxMag) maxMag = s;
      }
      const least: number = FALLBACK_CLOSENESS * Math.max(maxMag, Math.abs(rates[start - 1]!), Math.abs(rates[end + 1]!));
      for (let change: number = Infinity; change > least; ) {
        change = 0;
        for (let i: number = start; i <= end; ++i) {
          const l: number = invH[i - 1]!;
          const u: number = invH[i]!;
          const free: number =
            ((3 * slopes[i - 1]! - rates[i - 1]!) * l +
              (3 * slopes[i]! - rates[i + 1]!) * u) /
            (2 * (l + u));
          const clamped: number = Math.min(high[i]!, Math.max(low[i]!, free));
          const diff: number = Math.abs(clamped - rates[i]!);
          if (diff > change) change = diff;
          rates[i] = clamped;
        }
      }
    }
  }
  return rates;
}

/** Dual sign tolerance for primal-dual active-set release. */
const DUAL_TOLERANCE: number = 1e-12;

/** Fallback projected Gauss-Seidel stop relative to maximum slope. */
const FALLBACK_CLOSENESS: number = 1e-9;
