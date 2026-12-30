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
      defaultUses?: number | "retain";
      byInput?: Map<string, number | "retain">;
    }
  > = new Map();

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
    if (entry.uses > Number.MAX_SAFE_INTEGER - extra)
      throw new RangeError(
        `Planned query "${entry.query}" use count exceeds Number.MAX_SAFE_INTEGER.`,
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
          if ((prior ?? 0) > Number.MAX_SAFE_INTEGER - total)
            throw new RangeError(
              `Planned query "${entry.query}" accumulated use count exceeds Number.MAX_SAFE_INTEGER.`,
            );
          spec.byInput.set(version, (prior ?? 0) + total);
        }
      }
    } else if (entry.retained === true) {
      spec.defaultUses = "retain";
    } else if (spec.defaultUses !== "retain") {
      if ((spec.defaultUses ?? 0) > Number.MAX_SAFE_INTEGER - total)
        throw new RangeError(
          `Planned query "${entry.query}" accumulated default use count exceeds Number.MAX_SAFE_INTEGER.`,
        );
      spec.defaultUses = (spec.defaultUses ?? 0) + total;
    }
  }
  let hasReleasable: boolean = false;
  for (const spec of queries.values()) {
    if (typeof spec.defaultUses === "number") {
      hasReleasable = true;
      break;
    }
    if (spec.byInput !== undefined) {
      for (const count of spec.byInput.values()) {
        if (typeof count === "number") {
          hasReleasable = true;
          break;
        }
      }
      if (hasReleasable) break;
    }
  }
  return hasReleasable ? { queries } : undefined;
}
