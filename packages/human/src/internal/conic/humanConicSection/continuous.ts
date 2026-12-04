import type { IAutoMovieHumanConicSection, IAutoMovieViewChain } from "@automovie/interface";

import { offsets } from "./offsets";
import { resolve } from "./resolve";
import { matchShoulders } from "./matchShoulders";

export function continuous(
  values: readonly number[],
  layout: IAutoMovieHumanConicSection.ILayout,
  k: number,
): number[] {
  const chain: IAutoMovieViewChain.IInput = resolve(values, layout).input;
  const matched: [number, number] = matchShoulders(chain, layout, k, 1);
  const previous: number = (k + chain.points.length - 1) % chain.points.length;
  const out: number[] = [...values];
  const { shoulders }: { shoulders: number } = offsets(layout);
  out[shoulders + previous] = matched[0];
  out[shoulders + k] = matched[1];
  return out;
}
