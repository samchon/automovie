import type { IAutoMovieLoftContract } from "@automovie/interface";

import { binary64SumProductsSign } from "../../binary64/binary64SumProductsSign";

/**
 * Admit a layer ring that encloses area in XZ, or throw naming the producer.
 *
 * Uses exact `binary64SumProductsSign` on the original shoelace products so
 * translated rings at large coordinates do not cancel falsely to zero.
 */
export function ring(
  producer: string,
  layer: number,
  points: readonly (readonly [number, number, number])[],
): IAutoMovieLoftContract.IRing {
  const n: number = points.length;
  for (let i: number = 0; i < n; i++) {
    const [x, y, z]: readonly [number, number, number] = points[i]!;
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z))
      throw new Error(
        `${producer}: layer ${layer}'s ring point ${i} is not finite`,
      );
  }
  if (n < 3)
    throw new Error(
      `${producer}: layer ${layer}'s ring of ${n} points encloses no area`,
    );
  const terms: (readonly [number, number])[] = new Array(2 * n);
  for (let i: number = 0; i < n; i++) {
    const p: readonly [number, number, number] = points[i]!;
    const q: readonly [number, number, number] = points[(i + 1) % n]!;
    terms[2 * i] = [p[0], q[2]];
    terms[2 * i + 1] = [-q[0], p[2]];
  }
  if (binary64SumProductsSign(terms) === 0)
    throw new Error(
      `${producer}: layer ${layer}'s ring of ${n} points encloses no area`,
    );
  return points as IAutoMovieLoftContract.IRing;
}
