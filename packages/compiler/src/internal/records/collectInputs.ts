import type { IRead } from "./IRead";
import type { IRecord } from "./IRecord";

/**
 * List everything in the declarations that an answer rests on, each place once.
 *
 * What stands in an inline declaration that a computation on the way added is left
 * out. Its content follows from the code and from what was read before it.
 *
 * @reference [Salsa](https://github.com/salsa-rs/salsa): collecting minimum leaf input edges while eliding intermediate derived queries.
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
