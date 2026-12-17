/**
 * Read a symmetric matrix's positive part, `Σ max(λ, 0) v vᵀ` over its
 * eigenpairs, which `CostFromFunc::convex` keeps of a Hessian.
 *
 * The eigenpairs come from the cyclic Jacobi method (Golub and Van Loan 2013,
 * "Matrix Computations", 4th ed., section 8.5.3, each rotation the symmetric
 * Schur decomposition of Algorithm 8.5.1), swept until the off-diagonal
 * vanishes to the double's precision.
 *
 * @param a The symmetric matrix.
 * @returns Its positive part.
 */
export function readHumanPositivePart(
  a: readonly (readonly number[])[],
): number[][] {
  const n: number = a.length;
  const m: number[][] = a.map((row: readonly number[]): number[] => [...row]);
  const v: number[][] = a.map((row: readonly number[], i: number): number[] =>
    row.map((_: number, j: number): number => (i === j ? 1 : 0)),
  );
  const scale: number = a.reduce(
    (s: number, row: readonly number[]): number =>
      s + row.reduce((t: number, e: number): number => t + e * e, 0),
    0,
  );
  function off(): number {
    let s: number = 0;
    for (let i: number = 0; i < n; ++i)
      for (let j: number = 0; j < n; ++j) if (i !== j) s += m[i]![j]! ** 2;
    return s;
  }
  while (off() > Number.EPSILON ** 2 * scale)
    for (let p: number = 0; p < n - 1; ++p)
      for (let q: number = p + 1; q < n; ++q) {
        if (m[p]![q] === 0) continue;
        const tau: number = (m[q]![q]! - m[p]![p]!) / (2 * m[p]![q]!);
        const t: number =
          (tau >= 0 ? 1 : -1) / (Math.abs(tau) + Math.sqrt(1 + tau * tau));
        const c: number = 1 / Math.sqrt(1 + t * t);
        const s: number = t * c;
        for (let k: number = 0; k < n; ++k) {
          const kp: number = m[k]![p]!;
          const kq: number = m[k]![q]!;
          m[k]![p] = c * kp - s * kq;
          m[k]![q] = s * kp + c * kq;
        }
        for (let k: number = 0; k < n; ++k) {
          const pk: number = m[p]![k]!;
          const qk: number = m[q]![k]!;
          m[p]![k] = c * pk - s * qk;
          m[q]![k] = s * pk + c * qk;
        }
        for (let k: number = 0; k < n; ++k) {
          const kp: number = v[k]![p]!;
          const kq: number = v[k]![q]!;
          v[k]![p] = c * kp - s * kq;
          v[k]![q] = s * kp + c * kq;
        }
      }
  return a.map((row: readonly number[], i: number): number[] =>
    row.map((_: number, j: number): number => {
      let s: number = 0;
      for (let k: number = 0; k < n; ++k)
        if (m[k]![k]! > 0) s += m[k]![k]! * v[i]![k]! * v[j]![k]!;
      return s;
    }),
  );
}
