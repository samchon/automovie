import type { IAutoMovieCompilerJobRequest } from "../../session";
import type { IBasis } from "./IBasis";
import type { IRead } from "./IRead";
import type { IRecord } from "./IRecord";
import type { IRoot } from "./inputs/IRoot";
import { pathKey } from "./pathKey";

/**
 * List everything in the declarations that an answer rests on, each place once.
 *
 * What stands in an inline declaration that a computation on the way added is left
 * out. Its content follows from the code and from what was read before it.
 *
 * It is made of what the answers that the record read rest on, so answers that share one of them
 * walk below it once.
 *
 * Returns `null` when an `index` read occurred under an active overlay, because
 * overlay-dependent collection membership cannot be faithfully replayed from
 * base-forest `IRead` rows alone.
 *
 * @param known What was found of the records so far, over the same declarations. It is filled further.
 * @reference [Salsa](https://github.com/salsa-rs/salsa): collecting minimum leaf input edges while eliding intermediate derived queries.
 */
export function collectInputs(
  record: IRecord,
  known: Map<IRecord, IBasis>,
  trial?: IAutoMovieCompilerJobRequest.ITrial,
): readonly IRead[] | null {
  // Flattening removes the inline declaration and the finding that belongs to it.
  if (record.inlineAdmissions) return null;
  const result = new Map<string, IRead>();
  const pending: {
    readonly next: ReturnType<IBasis["reads"]["entries"]>;
    readonly hidden: ReadonlySet<string>;
  }[] = [];
  const seen = new Map<ReadonlySet<string>, Set<IRecord>>();
  let scopes: Map<string, ReadonlySet<string>> | undefined;
  let exclusions: Map<readonly IRoot[], ReadonlySet<string>> | undefined;
  enter(record, new Set());
  while (pending.length) {
    const { next, hidden } = pending[pending.length - 1]!;
    const step = next.next();
    if (step.done) {
      trial?.debit("dependencies");
      pending.pop();
      continue;
    }
    const [key, read] = step.value;
    trial?.debit("dependencies");
    if (read === null) return null;
    if ("record" in read) {
      if (!read.roots.length || read.roots.every((root) => hidden.has(root))) {
        enter(read.record, hidden);
        continue;
      }
      // Two calls can hide the same roots in different orders. The graph
      // below them then contributes exactly the same declaration reads.
      scopes ??= new Map();
      const roots = hidden.size === 0 && read.roots.length === 1
        ? read.roots
        : [...new Set([...hidden, ...read.roots])].sort((a, b) => a === b ? 0 : a < b ? -1 : 1);
      const key = JSON.stringify(roots);
      let scope = scopes.get(key);
      if (!scope) scopes.set(key, (scope = new Set(roots)));
      enter(read.record, scope);
      continue;
    }
    if (read.mode === "index" && hidden.size) return null;
    if (read.root !== undefined && hidden.has(read.root)) continue;
    if (typeof key === "string" && !result.has(key)) {
      trial?.debit("dependencies");
      result.set(key, read);
    }
  }
  return [...result.values()];

  function enter(from: IRecord, hidden: ReadonlySet<string>): void {
    let walked = seen.get(hidden);
    if (!walked) seen.set(hidden, (walked = new Set()));
    if (walked.has(from)) return;
    walked.add(from);
    let basis = known.get(from);
    if (basis === undefined || basis.edges !== from.edges) {
      const reads = new Map<string | number, IRead | null | { record: IRecord; roots: readonly string[] }>();
      // Flattened reads cannot distinguish an embedded dependency from
      // its child value or represent a refusal on a retained input.
      if (from.observesTrace || from.retry) reads.set(reads.size, null);
      for (const edge of from.edges) {
        trial?.debit("dependencies");
        const inner = edge.inner;
        if (edge.type === "record") {
          // No flattened set of current leaves can stand for a version of
          // a child that the parent did not consume.
          if (edge.record.released || edge.record.version !== edge.version ||
              edge.record.serial !== edge.serial) {
            reads.set(reads.size, null);
            break;
          }
          reads.set(reads.size, { record: edge.record, roots: inner.map(({ key }) => key) });
          continue;
        }
        const { collection, root, id, path, mode } = edge;
        if (mode === "index" && inner.length) {
          // A collection under an inline root cannot be reconstructed from the entry.
          reads.set(reads.size, null);
          break;
        }
        if (root !== undefined && inner.length) {
          if (inner.length === 1) {
            if (inner[0]!.key === root) continue;
          } else {
            exclusions ??= new Map();
            let hidden = exclusions.get(inner);
            if (!hidden) exclusions.set(inner, (hidden = new Set(inner.map((one) => one.key))));
            if (hidden.has(root)) continue;
          }
        }
        const key = JSON.stringify([collection, root, id, pathKey(path), mode]);
        if (!reads.has(key)) reads.set(key, { collection, root, id, path, mode, digest: edge.digest });
      }
      basis = { edges: from.edges, reads };
      known.set(from, basis);
    }
    pending.push({ next: basis.reads.entries(), hidden });
  }
}
