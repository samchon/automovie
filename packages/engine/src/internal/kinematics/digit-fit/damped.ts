/*
 * A normal matrix with its damping on the diagonal.
 */
export function damped(A: number[][], mu: number): number[][] {
  return A.map((row: number[], i: number): number[] =>
    row.map((v: number, j: number): number => (i === j ? v + mu : v)),
  );
}
