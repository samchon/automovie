import type { IAutoMovieLoftChain } from "@automovie/interface";

export function closed(
  chain: IAutoMovieLoftChain,
  end: "bottom" | "top",
): boolean {
  return chain.pole?.end === end || chain.opposite?.end === end;
}
