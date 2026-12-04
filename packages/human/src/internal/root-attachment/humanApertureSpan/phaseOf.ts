import type { IAutoMovieLoftChain } from "@automovie/interface";

import { nearest } from "./nearest";

export function phaseOf(
  chain: IAutoMovieLoftChain,
  s: number,
  point: readonly number[],
  guess: number,
): number {
  return nearest(
    chain,
    s,
    (x: readonly number[]): number =>
      (x[0]! - point[0]!) ** 2 +
      (x[1]! - point[1]!) ** 2 +
      (x[2]! - point[2]!) ** 2,
    guess,
  );
}
