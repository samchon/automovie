/**
 * Solve ranks of equations by their null spaces: least squares of each rank inside
 * the freedom that the ranks before it leave, and the shortest vector at the end.
 *
 * It shares no step with an active set. The eigenvalues come from Jacobi's
 * rotations, so nothing here depends on the code that a test compares with it.
 */
export function cascadeEquations(
  size: number,
  ranks: readonly { readonly rows: readonly (readonly number[])[]; readonly values: readonly number[] }[],
): number[] {
  let answer: number[] = Array.from({ length: size }, (): number => 0);
  let free: number[][] = answer.map((_, row: number): number[] => answer.map((__, column: number): number => Number(row === column)));
  for (const { rows, values } of ranks) {
    const width: number = free[0]!.length;
    if (width === 0) break;
    // Apply one common change of units before squaring. Scaling individual
    // equations would change the compromise between contradictory rows.
    let scale = 0;
    for (const row of rows) for (const value of row) scale = Math.max(scale, Math.abs(value));
    if (!scale) continue;
    const normalized = rows.map((row) => row.map((value) => value / scale));
    const inside: number[][] = normalized.map((row) => Array.from({ length: width }, (_, column: number): number =>
      row.reduce((sum, value, index) => sum + value * free[index]![column]!, 0)));
    const wanted: number[] = normalized.map((row, index) => row.reduce((sum, value, column) => sum - value * answer[column]!, values[index]! / scale));
    const square: number[][] = Array.from({ length: width }, (_, left: number): number[] => Array.from({ length: width }, (__, right: number): number =>
      inside.reduce((sum, row) => sum + row[left]! * row[right]!, 0)));
    const turned: number[][] = square.map((_, row: number): number[] => square.map((__, column: number): number => Number(row === column)));
    for (let sweep: number = 0; sweep < 60; ++sweep) {
      let off: number = 0;
      for (let p: number = 0; p < width; ++p)
        for (let q: number = p + 1; q < width; ++q) {
          off += square[p]![q]! * square[p]![q]!;
          if (Math.abs(square[p]![q]!) < 1e-18) continue;
          const slope: number = (square[q]![q]! - square[p]![p]!) / (2 * square[p]![q]!);
          const tangent: number = (slope < 0 ? -1 : 1) / (Math.abs(slope) + Math.sqrt(slope * slope + 1));
          const cosine: number = 1 / Math.sqrt(tangent * tangent + 1);
          const sine: number = tangent * cosine;
          const turn = (get: (index: number) => [number, number], set: (index: number, left: number, right: number) => void): void => {
            for (let index: number = 0; index < width; ++index) {
              const [left, right] = get(index);
              set(index, cosine * left - sine * right, sine * left + cosine * right);
            }
          };
          for (const matrix of [square, turned])
            turn((index) => [matrix[index]![p]!, matrix[index]![q]!], (index, left, right): void => {
              matrix[index]![p] = left;
              matrix[index]![q] = right;
            });
          turn((index) => [square[p]![index]!, square[q]![index]!], (index, left, right): void => {
            square[p]![index] = left;
            square[q]![index] = right;
          });
        }
      if (off < 1e-30) break;
    }
    const slope: number[] = Array.from({ length: width }, (_, column: number): number => inside.reduce((sum, row, index) => sum + row[column]! * wanted[index]!, 0));
    const step: number[] = slope.map((): number => 0);
    const left: number[] = [];
    for (let mode: number = 0; mode < width; ++mode) {
      if (square[mode]![mode]! <= 1e-10) {
        left.push(mode);
        continue;
      }
      const part: number = slope.reduce((sum, value, index) => sum + value * turned[index]![mode]!, 0) / square[mode]![mode]!;
      for (let index: number = 0; index < width; ++index) step[index] = step[index]! + part * turned[index]![mode]!;
    }
    answer = answer.map((value, row) => step.reduce((sum, part, column) => sum + part * free[row]![column]!, value));
    free = free.map((row) => left.map((mode) => row.reduce((sum, value, column) => sum + value * turned[column]![mode]!, 0)));
  }
  return answer;
}
