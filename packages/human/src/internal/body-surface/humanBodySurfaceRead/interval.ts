import type { IAutoMovieLoftChain } from "@automovie/interface";

export function interval(
  target: IAutoMovieLoftChain,
  lower: number,
  upper: number,
): string {
  const middle: number = (lower + upper) / 2;
  let k: number = 0;
  while (k < target.layers.length - 2 && target.layers[k + 1]!.y <= middle)
    k++;
  return target.name + "/" + k.toString();
}
