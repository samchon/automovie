import { prepareBlockCholesky } from "../block-cholesky/prepareBlockCholesky";
import type { IPatchSystem } from "./IPatchSystem";
import type { IPatchTerm } from "./IPatchTerm";

/**
 * Prepare the factorization of sparse symmetric matrices whose unknowns have
 * places in space. Neighbouring unknowns share a dense block: the places are
 * halved across their longest side until a part is small enough, so the blocks
 * join few others.
 *
 * @param terms Matrices whose entries every later sum may use.
 * @param places Flat coordinates of the unknowns.
 */
export function preparePatchSystem(
  terms: readonly IPatchTerm[],
  places: ArrayLike<number>,
): IPatchSystem {
  const count: number = places.length / 3;
  const parts: number[][] = [];
  const waiting: number[][] = [Array.from({ length: count }, (_, i) => i)];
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
  const block: Int32Array = new Int32Array(count);
  const within: Int32Array = new Int32Array(count);
  const position: Int32Array = new Int32Array(count);
  let at: number = 0;
  parts.forEach((part, b): void =>
    part.forEach((i, k): void => {
      block[i] = b;
      within[i] = k;
      position[i] = at++;
    }),
  );
  const joined: Map<number, [number, number]> = new Map();
  for (const { rows } of terms)
    rows.forEach((row, i): void => {
      for (const j of row.keys())
        if (block[i]! > block[j]!)
          joined.set(block[i]! * parts.length + block[j]!, [
            block[i]!,
            block[j]!,
          ]);
    });
  const cholesky = prepareBlockCholesky({
    sizes: parts.map((part) => part.length),
    pairs: [...joined.values()],
  });
  const undamped: Float64Array = new Float64Array(count);
  return {
    covers: (asked) =>
      asked.every(
        ({ rows }) =>
          rows.length === count &&
          rows.every((row, i) => {
            for (const j of row.keys())
              if (
                block[i]! > block[j]! &&
                !joined.has(block[i]! * parts.length + block[j]!)
              )
                return false;
            return true;
          }),
      ),
    factor: (asked) => {
      cholesky.values.fill(0);
      for (const { rows, weight } of asked)
        rows.forEach((row, i): void => {
          for (const [j, value] of row)
            if (block[i]! >= block[j]!)
              cholesky.values[
                cholesky.offset(block[i]!, block[j]!) +
                  within[i]! * parts[block[j]!]!.length +
                  within[j]!
              ]! += weight * value;
        });
      if (cholesky.factor(undamped) !== -1) return null;
      return (right) => {
        const ordered: Float64Array = new Float64Array(count);
        for (let i: number = 0; i < count; ++i)
          ordered[position[i]!] = right[i]!;
        cholesky.solve(ordered, ordered);
        return Float64Array.from(right, (_, i) => ordered[position[i]!]!);
      };
    },
  };
}

/** Unknowns gathered into one dense block. */
const BLOCK: number = 16;
