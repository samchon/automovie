/**
 * Signed chart area (rad mm) of a non-winding periodic cubic root, phase
 * first and station second. Green's integral of phase d(station) reduces
 * to control-point cross products. For cardinal cubic B, integrating
 * B(u) B'(u-d) over their common spans gives (245,56,1)/720 for positive
 * separations d=1,2,3, zero farther away, and opposite signs for -d.
 * Subtract a local origin before multiplication to avoid cancellation
 * at a high station or on a lifted phase branch.
 */
export function humanBodyRootsArea(root: readonly number[]): number {
  const n: number = root.length / 2;
  let sum: number = 0;
  for (let i: number = 0; i < n; ++i) {
    const t: number = root[n + i]! - root[n]!;
    const s: number = root[i]! - root[0]!;
    for (let d: number = 1; d <= 3; ++d) {
      const j: number = (i + d) % n;
      const cross: number = t * (root[j]! -
        root[0]!) -
        s * (root[n +
        j]! -
        root[n]!);
      sum += (d === 1 ? 245 : d === 2 ? 56 : 1) * cross;
    }
  }
  return sum / 720;
}
