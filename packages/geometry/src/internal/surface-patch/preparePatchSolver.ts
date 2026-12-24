import { prepareBlockCholesky } from "../block-cholesky/prepareBlockCholesky";

/**
 * Factor a sparse symmetric positive definite matrix whose unknowns have places
 * in space. Neighbouring unknowns share a dense block: the places are halved
 * across their longest side until a part is small enough, so the blocks join
 * few others.
 *
 * @param rows Each row's nonzero entries by column, both triangles.
 * @param places Flat coordinates of the unknowns.
 * @returns The solver, or null when the matrix is not positive definite.
 */
export function preparePatchSolver(
  rows: readonly ReadonlyMap<number, number>[],
  places: ArrayLike<number>,
): ((right: Float64Array) => Float64Array) | null {
  const parts: number[][] = [];
  const waiting: number[][] = [rows.map((_, i) => i)];
  while (waiting.length > 0) {
    const part: number[] = waiting.pop()!;
    if (part.length <= BLOCK) {
      if (part.length > 0) parts.push(part);
      continue;
    }
    let axis: number = 0;
    let widest: number = -1;
    for (let d: number = 0; d < 3; ++d) {
      let low: number = Infinity;
      let high: number = -Infinity;
      for (const i of part) {
        low = Math.min(low, places[3 * i + d]!);
        high = Math.max(high, places[3 * i + d]!);
      }
      if (high - low > widest) {
        widest = high - low;
        axis = d;
      }
    }
    part.sort((a, b) => places[3 * a + axis]! - places[3 * b + axis]! || a - b);
    const middle: number = part.length >> 1;
    waiting.push(part.slice(middle), part.slice(0, middle));
  }
  const block: Int32Array = new Int32Array(rows.length);
  const within: Int32Array = new Int32Array(rows.length);
  const position: Int32Array = new Int32Array(rows.length);
  let at: number = 0;
  parts.forEach((part, b): void =>
    part.forEach((i, k): void => {
      block[i] = b;
      within[i] = k;
      position[i] = at++;
    }),
  );
  const joined: Map<number, [number, number]> = new Map();
  rows.forEach((row, i): void => {
    for (const j of row.keys())
      if (block[i]! > block[j]!)
        joined.set(block[i]! * parts.length + block[j]!, [block[i]!, block[j]!]);
  });
  const cholesky = prepareBlockCholesky({
    sizes: parts.map((part) => part.length),
    pairs: [...joined.values()],
  });
  rows.forEach((row, i): void => {
    for (const [j, value] of row)
      if (block[i]! >= block[j]!)
        cholesky.values[
          cholesky.offset(block[i]!, block[j]!) +
            within[i]! * parts[block[j]!]!.length +
            within[j]!
        ] = value;
  });
  if (cholesky.factor(new Float64Array(rows.length)) !== -1) return null;
  return (right) => {
    const ordered: Float64Array = new Float64Array(right.length);
    for (let i: number = 0; i < right.length; ++i)
      ordered[position[i]!] = right[i]!;
    cholesky.solve(ordered, ordered);
    return Float64Array.from(right, (_, i) => ordered[position[i]!]!);
  };
}

/** Unknowns gathered into one dense block. */
const BLOCK: number = 16;
