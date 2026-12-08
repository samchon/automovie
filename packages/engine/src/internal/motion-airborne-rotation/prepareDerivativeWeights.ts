import type { IStencil } from "./IStencil";

/**
 * The fourth-order first-derivative weights at a knot over the five knots
 * nearest it (two either side inside, one-sided at the two knots nearest each
 * end), per second, for knots at any seconds: the weights of Fornberg's
 * recursion for arbitrary grids (Fornberg 1988, Mathematics of Computation
 * 51:699-706), which on uniform knots are the classical five-point ones.
 */
export function prepareDerivativeWeights(
  times: readonly number[],
): (time: number, k: number) => IStencil {
  const last: number = times.length - 1;
  return (z: number, k: number): IStencil => {
    const start: number = Math.min(Math.max(0, k - 2), last - 4);
    const nodes: number[] = [];
    for (let j: number = 0; j < 5; ++j) nodes.push(times[start + j]!);

    // Fornberg's recursion for derivative orders 0 and 1 at `z`.
    const c: number[][] = nodes.map((): number[] => [0, 0]);
    let c1: number = 1;
    let c4: number = nodes[0]! - z;
    c[0]![0] = 1;
    for (let i: number = 1; i < 5; ++i) {
      const mn: number = Math.min(i, 1);
      let c2: number = 1;
      const c5: number = c4;
      c4 = nodes[i]! - z;
      for (let j: number = 0; j < i; ++j) {
        const c3: number = nodes[i]! - nodes[j]!;
        c2 *= c3;
        if (j === i - 1) {
          for (let m: number = mn; m >= 1; --m)
            c[i]![m] = (c1 * (m * c[i - 1]![m - 1]! - c5 * c[i - 1]![m]!)) / c2;
          c[i]![0] = (-c1 * c5 * c[i - 1]![0]!) / c2;
        }
        for (let m: number = mn; m >= 1; --m)
          c[j]![m] = (c4 * c[j]![m]! - m * c[j]![m - 1]!) / c3;
        c[j]![0] = (c4 * c[j]![0]!) / c3;
      }
      c1 = c2;
    }
    return { start, weights: c.map((row: number[]): number => row[1]!) };
  };
}
