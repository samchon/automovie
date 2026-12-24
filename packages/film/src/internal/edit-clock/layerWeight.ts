import type { ILayerSpan } from "./ILayerSpan";
import type { IRatio } from "./IRatio";
import { displayTime } from "./displayTime";
import { subtractTime } from "./subtractTime";

/** Read how much of the picture under it a clip covers. */
export function layerWeight(
  { start, weights }: Pick<ILayerSpan, "start" | "weights">,
  time: IRatio,
): number {
  if (weights === null) return 1;
  const second: number = displayTime(subtractTime(time, start));
  const next: number = weights.findIndex(({ at }): boolean => at > second);
  if (next === 0) return weights[0]!.weight;
  if (next === -1) return weights.at(-1)!.weight;
  const a: (typeof weights)[number] = weights[next - 1]!;
  const b: (typeof weights)[number] = weights[next]!;
  const share: number = (second - a.at) / (b.at - a.at);
  return (1 - share) * a.weight + share * b.weight;
}
