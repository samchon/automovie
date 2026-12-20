import type { IAutoMovieSampledChannel } from "@automovie/interface";

// shared

export function setChannel(
  sampled: Map<string, IAutoMovieSampledChannel>,
  key: string,
  channel: IAutoMovieSampledChannel["channel"],
  value: number[],
): void {
  const existing: IAutoMovieSampledChannel | undefined = sampled.get(key);
  if (existing !== undefined) existing.value = value;
  else sampled.set(key, { channel, value });
}
