import type { IAutoMovieCompilerJobRequest } from "../../session";
import type { ICharge } from "./ICharge";

/**
 * Enumerate unique backing stores for a standalone copy or a size check.
 * A destination which already owns a root also owns its entire subtree.
 */
export function* storageOf(
  charges: ReadonlyMap<object, ICharge>,
  roots: ReadonlyMap<object, number>,
  seen: Set<object> = new Set(),
  held?: Pick<ReadonlySet<object>, "has">,
  trial?: IAutoMovieCompilerJobRequest.ITrial,
): Generator<readonly [object, number]> {
  const pending: ReadonlyMap<object, number>[] = [roots];
  while (pending.length) {
    for (const entry of pending.pop()!) {
      trial?.debit("dependencies");
      const owner: object = entry[0];
      if (held?.has(owner) || seen.has(owner)) continue;
      seen.add(owner);
      yield entry;
      const children = charges.get(owner)?.children;
      if (children) pending.push(children);
    }
  }
}
