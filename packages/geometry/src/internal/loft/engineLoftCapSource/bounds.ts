import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";


/** Station range of a chain, extended to its retained cap sources. */
export function bounds(chain: IAutoMovieLoftChain): [number, number] {
  const out: [number, number] = [
    chain.layers[0]!.y,
    chain.layers[chain.layers.length - 1]!.y,
  ];
  for (const pole of [chain.pole, chain.opposite]) {
    if (pole?.source === undefined) continue;
    out[pole.end === "bottom" ? 0 : 1] = pole.source.station;
  }
  return out;
}
