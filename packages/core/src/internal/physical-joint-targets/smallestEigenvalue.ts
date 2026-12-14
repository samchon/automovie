import { determinantOfRows } from "../matrix/matrix3";

/*
 * The smallest eigenvalue of a symmetric 3 x 3 matrix in closed form (Smith
 * 1961, "Eigenvalues of a symmetric 3 x 3 matrix", Communications of the ACM
 * 4(4) p.168).
 */
export function smallestEigenvalue(m: readonly (readonly number[])[]): number {
  function a(i: number, j: number): number {
    return m[i]![j]!;
  }
  const p1: number = a(0, 1) ** 2 + a(0, 2) ** 2 + a(1, 2) ** 2;
  const q: number = (a(0, 0) + a(1, 1) + a(2, 2)) / 3;
  const p2: number =
    (a(0, 0) - q) ** 2 + (a(1, 1) - q) ** 2 + (a(2, 2) - q) ** 2 + 2 * p1;
  if (p2 <= 0) return q;
  const p: number = Math.sqrt(p2 / 6);
  function b(i: number, j: number): number {
    return (a(i, j) - (i === j ? q : 0)) / p;
  }
  const det: number = determinantOfRows([
    [b(0, 0), b(0, 1), b(0, 2)],
    [b(1, 0), b(1, 1), b(1, 2)],
    [b(2, 0), b(2, 1), b(2, 2)],
  ]);
  const phi: number = Math.acos(Math.min(1, Math.max(-1, det / 2))) / 3;
  return q + 2 * p * Math.cos(phi + (2 * Math.PI) / 3);
}
