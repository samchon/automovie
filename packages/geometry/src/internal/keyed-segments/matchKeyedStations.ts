import type { IAutoMovieKeyedChain } from "@automovie/interface";

import type { IKeyedSegmentFault } from "./IKeyedSegmentFault";
import type { ISampledKeyedChain } from "./ISampledKeyedChain";
import type { ISampledKeyedSegment } from "./ISampledKeyedSegment";
import { sampleKeyedChain } from "./sampleKeyedChain";

/**
 * Sample and match keyed segment chains across ordered stations of a sweep or skin.
 *
 * Every station must expose the same authored segment keys as the first station.
 * Mismatches report the station index and missing or unexpected keys while returning
 * sampled chains for all stations and O(1) key correspondences for shared keys.
 */
export function matchKeyedStations(
  stations: readonly {
    readonly key?: string;
    readonly chain: IAutoMovieKeyedChain;
  }[],
  basePath: readonly (string | number)[] = [],
): {
  readonly sampled: readonly ISampledKeyedChain[];
  readonly byKey: ReadonlyMap<string, readonly ISampledKeyedSegment[]>;
  readonly faults: readonly IKeyedSegmentFault[];
} {
  const sampled: ISampledKeyedChain[] = [];
  const faults: IKeyedSegmentFault[] = [];

  for (let i = 0; i < stations.length; ++i) {
    const station = stations[i]!;
    const result: ISampledKeyedChain = sampleKeyedChain(station.chain, [
      ...basePath,
      "stations",
      i,
    ]);
    sampled.push(result);
    faults.push(...result.faults);
  }

  const byKey = new Map<string, ISampledKeyedSegment[]>();
  if (sampled.length === 0) {
    return { sampled, byKey, faults };
  }

  const reference = sampled[0]!;
  const referenceKeys: readonly string[] = [...reference.byKey.keys()];
  const referenceKeySet = new Set<string>(referenceKeys);

  for (const key of referenceKeys) {
    byKey.set(key, [reference.byKey.get(key)!]);
  }

  for (let i = 1; i < sampled.length; ++i) {
    const current = sampled[i]!;
    const currentKeys: readonly string[] = [...current.byKey.keys()];
    const currentKeySet = new Set<string>(currentKeys);

    const missing: string[] = referenceKeys.filter((k) => !currentKeySet.has(k));
    const extra: string[] = currentKeys.filter((k) => !referenceKeySet.has(k));
    const orderMismatch: boolean =
      missing.length === 0 &&
      extra.length === 0 &&
      referenceKeys.some((k, idx) => currentKeys[idx] !== k);

    if (missing.length > 0 || extra.length > 0 || orderMismatch) {
      const mismatchedKeys: string[] =
        missing.length > 0 || extra.length > 0
          ? [...missing, ...extra]
          : [...currentKeys];
      faults.push({
        kind: "unequal-station-keys",
        path: [...basePath, "stations", i],
        keys: mismatchedKeys,
        message:
          missing.length > 0 || extra.length > 0
            ? `Station ${i} has unequal segment keys (missing: [${missing.join(", ")}], extra: [${extra.join(", ")}])`
            : `Station ${i} segment keys differ in order from station 0`,
      });
    }

    for (const key of referenceKeys) {
      const seg = current.byKey.get(key);
      if (seg) {
        byKey.get(key)!.push(seg);
      }
    }
  }

  return { sampled, byKey, faults };
}
