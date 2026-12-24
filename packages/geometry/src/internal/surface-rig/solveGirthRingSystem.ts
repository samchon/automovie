/**
 * Solve the dense order-`n` system `a x = b` into `x`.
 *
 * Gaussian elimination with partial pivoting; `a` and `b` stay intact.
 *
 * @returns Whether the system has one solution; `x` stays as it was without.
 */
export function solveGirthRingSystem(
  a: Float64Array,
  b: Float64Array,
  x: Float64Array,
  n: number,
): boolean {
  const m: Float64Array = a.slice();
  const r: Float64Array = b.slice();
  for (let c: number = 0; c < n; ++c) {
    let pivot: number = c;
    for (let i: number = c + 1; i < n; ++i)
      if (Math.abs(m[i * n + c]!) > Math.abs(m[pivot * n + c]!)) pivot = i;
    if (Math.abs(m[pivot * n + c]!) <= 0) return false;
    if (pivot !== c) {
      for (let j: number = 0; j < n; ++j) {
        const t: number = m[c * n + j]!;
        m[c * n + j] = m[pivot * n + j]!;
        m[pivot * n + j] = t;
      }
      const t: number = r[c]!;
      r[c] = r[pivot]!;
      r[pivot] = t;
    }
    for (let i: number = c + 1; i < n; ++i) {
      const f: number = m[i * n + c]! / m[c * n + c]!;
      for (let j: number = c; j < n; ++j) m[i * n + j]! -= f * m[c * n + j]!;
      r[i]! -= f * r[c]!;
    }
  }
  for (let i: number = n - 1; i >= 0; --i) {
    let s: number = r[i]!;
    for (let j: number = i + 1; j < n; ++j) s -= m[i * n + j]! * x[j]!;
    x[i] = s / m[i * n + i]!;
  }
  return true;
}
