import type { IAutoMovieLoftChain } from "@automovie/interface";

/** Tell whether a pole closes the chain at one end. */
export function closed(
  chain: IAutoMovieLoftChain,
  end: "bottom" | "top",
): boolean {
  return chain.pole?.end === end || chain.opposite?.end === end;
}
