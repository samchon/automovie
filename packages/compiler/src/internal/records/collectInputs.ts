import type { IRead } from "./IRead";
import type { IRecord } from "./IRecord";

/**
 * List everything in the declarations that an answer rests on, each place once.
 *
 * What stands in an inline declaration that a computation on the way added is left
 * out. Its content follows from the code and from what was read before it.
 *
 * @reference salsa-rs/salsa 72657530fc98d6440bfd46efec7abe6c042b6b14 (Apache-2.0 or MIT),
 *   `src/function.rs` lines 840 to 937, `collect_minimum_serialized_edges`. The method is
 *   taken: the inputs of an answer are kept with it, and everything between is left out.
 */
export function collectInputs(record: IRecord): readonly IRead[] {
  const found: Map<string, IRead> = new Map();
  const walked: Set<IRecord> = new Set();
  function walk(from: IRecord, added: readonly string[]): void {
    if (walked.has(from)) return;
    walked.add(from);
    for (const edge of from.edges) {
      const laid: readonly string[] = [
        ...added,
        ...edge.inner.map(({ key }) => key),
      ];
      if (edge.type === "record") walk(edge.record, laid);
      else if (edge.root === undefined || !laid.includes(edge.root)) {
        const { collection, root, id, path, mode, digest }: IRead = edge;
        const place: string = JSON.stringify([
          collection,
          id ?? null,
          path,
          mode,
        ]);
        if (!found.has(place))
          found.set(place, { collection, root, id, path, mode, digest });
      }
    }
  }
  walk(record, []);
  return [...found.values()];
}
