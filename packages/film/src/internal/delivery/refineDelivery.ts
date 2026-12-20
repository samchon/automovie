import type { IAutoMovieExportOptions, IAutoMovieExportSource } from "@automovie/interface";

import { linearTuple } from "./linearTuple";
import { trackMetric } from "./trackMetric";
import { trackResidual } from "./trackResidual";

// The quarter probes used by the exchange animation corpus expose a curve
// crossing its chord at the midpoint. This establishes a sampled maximum only.
export function refineDelivery(
  tracks: readonly IAutoMovieExportSource.IChannel[],
  mandatory: readonly number[],
  keys: Map<number, readonly Float64Array[]>,
  options: Omit<IAutoMovieExportOptions, "revision">,
  sample: (time: number) => readonly Float64Array[] | null,
): boolean {
  const sampled: [number, number][] = [];
  for (const [index, track] of tracks.entries()) {
    if (track.interpolation !== "sampled") continue;
    const budget: IAutoMovieExportOptions.IBudget | undefined = options.budgets.find((item): boolean =>
      item.feature === "animation" && item.metric === trackMetric(track.path));
    if (!budget || budget.coverage !== "sampled" || !(budget.maximum >= 0 && Number.isFinite(budget.maximum))) return false;
    sampled.push([index, budget.maximum]);
  }
  if (!sampled.length) return true;
  const stack: [number, number, number][] = [];
  for (let i: number = 1; i < mandatory.length; ++i) {
    const a: number = mandatory[i - 1]!;
    const b: number = mandatory[i]!;
    stack.push([a, a + (b - a) / 2, b]);
  }
  while (stack.length) {
    const [a, m, b] = stack.pop()!;
    const first: number = a + (b - a) / 4;
    const last: number = a + 0.75 * (b - a);
    if (!(a < first && first < m && m < last && last < b)) return false;
    let split: boolean = false;
    for (const time of [first, m, last]) {
      const observation: readonly Float64Array[] | null = sample(time);
      if (!observation) return false;
      for (const [index, tolerance] of sampled) {
        const property: string = tracks[index]!.path;
        const chord: number[] = linearTuple(property, keys.get(a)![index]!, keys.get(b)![index]!, (time - a) / (b - a));
        if (!(trackResidual(property, observation[index]!, chord) <= tolerance)) split = true;
      }
    }
    if (!split) continue;
    const pivot: readonly Float64Array[] | null = sample(m);
    if (!pivot) return false;
    keys.set(m, pivot);
    stack.push([m, last, b], [a, first, m]);
  }
  return true;
}
