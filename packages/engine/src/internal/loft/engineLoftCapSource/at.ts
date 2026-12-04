import type { IAutoMovieLoftCapSource, IAutoMovieLoftChain } from "@automovie/interface";

export function at(
  chain: IAutoMovieLoftChain,
  station: number,
): IAutoMovieLoftCapSource.ISource | null {
  const first: number = chain.layers[0]!.y;
  const last: number = chain.layers[chain.layers.length - 1]!.y;
  if (station >= first && station <= last) return null;
  for (const pole of [chain.pole, chain.opposite]) {
    if (pole?.source === undefined) continue;
    const source: IAutoMovieLoftCapSource.ISource = pole.source;
    if (
      station < Math.min(source.station, source.adjacent) ||
      station > Math.max(source.station, source.adjacent)
    )
      continue;
    return source;
  }
  return null;
}
