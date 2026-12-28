import type { IRequestPlan } from "./IRequestPlan";
import { versionOf } from "./versionOf";

/**
 * Construct a trustworthy intermediate use plan for one outermost request.
 *
 * Returns `undefined` (conservative end-of-request trimming) whenever
 * `dynamicReaders` is true or no releasable planned entry remains. Each
 * entry's effective use count sums its direct consumers plus any additional
 * known observers (`extraReaders`: reports, aliases, callbacks). Entries
 * marked `retained` are explicitly excluded from mid-request release.
 */
export function createUsePlan(props: {
  readonly entries: readonly {
    readonly query: string;
    readonly input?: unknown;
    readonly hasInput?: boolean;
    readonly uses: number;
    readonly extraReaders?: number;
    readonly retained?: boolean;
  }[];
  readonly dynamicReaders?: boolean;
}): IRequestPlan | undefined {
  if (props.dynamicReaders === true || props.entries.length === 0)
    return undefined;
  const queries: Map<
    string,
    {
      defaultUses?: number;
      byInput?: Map<string, number | "retain">;
    }
  > = new Map();
  let releasableCount: number = 0;

  for (let i: number = 0; i < props.entries.length; ++i) {
    const entry = props.entries[i]!;
    if (!Number.isSafeInteger(entry.uses) || entry.uses < 1)
      throw new RangeError(
        `Planned query "${entry.query}" requires a positive safe integer use count.`,
      );
    const extra: number = entry.extraReaders ?? 0;
    if (!Number.isSafeInteger(extra) || extra < 0)
      throw new RangeError(
        `Planned query "${entry.query}" requires a non-negative safe integer extraReaders count.`,
      );
    const total: number = entry.uses + extra;
    let spec = queries.get(entry.query);
    if (spec === undefined) {
      spec = {};
      queries.set(entry.query, spec);
    }
    const keyed: boolean =
      entry.hasInput === true || entry.input !== undefined;
    if (keyed) {
      const version: string = versionOf(entry.input);
      spec.byInput ??= new Map();
      if (entry.retained === true) {
        spec.byInput.set(version, "retain");
      } else {
        const prior = spec.byInput.get(version);
        if (prior !== "retain") {
          spec.byInput.set(version, (prior ?? 0) + total);
          ++releasableCount;
        }
      }
    } else if (entry.retained !== true) {
      spec.defaultUses = (spec.defaultUses ?? 0) + total;
      ++releasableCount;
    }
  }
  return releasableCount > 0 ? { queries } : undefined;
}
