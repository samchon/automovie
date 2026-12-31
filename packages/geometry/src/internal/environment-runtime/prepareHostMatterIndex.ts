import { compareCodeUnits } from "../text-order/compareCodeUnits";
import type { IHostMatter } from "./IHostMatter";

/** Resolve canonical names before considering any shorthand. */
export function prepareHostMatterIndex(hosts: readonly IHostMatter[]) {
  const byId = new Map<string, IHostMatter>();
  const candidates = new Map<string, Set<string>>();
  for (const host of hosts) {
    byId.set(host.id, host);
    for (const name of host.aliases ?? []) {
      let ids = candidates.get(name);
      if (!ids) candidates.set(name, ids = new Set());
      ids.add(host.id);
    }
  }
  const ambiguous = new Map<string, string[]>();
  for (const [name, ids] of candidates) {
    if (byId.has(name)) continue;
    const names = [...ids].sort(compareCodeUnits);
    if (names.length === 1) byId.set(name, byId.get(names[0]!)!);
    else ambiguous.set(name, names);
  }
  return { byId, ambiguous };
}
