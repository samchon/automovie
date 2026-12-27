import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IJudgedLeaf } from "./IJudgedLeaf";
import type { ILeafPart } from "./ILeafPart";
import { walkMisses } from "./walkMisses";

/**
 * Find where a leaf is missed most over some spans.
 *
 * What is returned was read at its second, or in a span around it that is as short as the tolerance
 * of time. The true peak is greater by at most a quarter of the tolerance, or lies unread in such a span.
 *
 * @param before What is known of the span before the first one.
 */
export function findWorst(
  leaf: IJudgedLeaf,
  spans: readonly IAutoMovieMotionInterval[],
  before: ILeafPart | null,
  shortest: number,
): IWorst {
  let [miss, second]: [number, number] = [-1, spans[0]!.start];
  let by: ILeafPart["by"] = "proof";
  walkMisses(spans, before, leaf.enclose, (part, { start, end }) => {
    if (part.worst !== undefined) {
      if (part.reached > miss) [miss, second] = [part.reached, part.worst];
      return "go";
    }
    if (part.miss.first > miss) [miss, second] = [part.miss.first, start];
    if (part.miss.last > miss) [miss, second] = [part.miss.last, end];
    if (part.by === "samples") by = "samples";
    if (part.miss.most <= miss + 0.25 || part.missing !== null) return "go";
    if (leaf.extrema && start < end) {
      for (const at of leaf.extrema(start, end)) {
        const point = leaf.enclose(at, at, null);
        if (point.missing !== null) continue;
        const actual: number = point.miss.first;
        if (actual > miss || (actual === miss && at < second))
          [miss, second] = [actual, at];
      }
      return "go";
    }
    if (end - start > shortest) return "halve";
    const middle: number = start + (end - start) / 2;
    if (middle > start && middle < end && part.reached > miss)
      [miss, second] = [part.reached, middle];
    return "go";
  });
  return { miss, second, by };
}

/** The greatest miss of a leaf that was read, as a share of its tolerance. */
interface IWorst {
  readonly miss: number;
  readonly second: number;
  readonly by: ILeafPart["by"];
}
