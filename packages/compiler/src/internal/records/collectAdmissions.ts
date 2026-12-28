import type {
  AutoMovieCompilerFindingKind,
  IAutoMovieCompilerFinding,
} from "@automovie/interface";

import type { IRecord } from "./IRecord";
import type { IForest } from "./inputs/IForest";
import { rootKey } from "./inputs/rootKey";

/**
 * Collect admission findings attached to roots of `forest` that were read
 * directly or transitively through `records` without being shadowed by an
 * inline overlay.
 */
export function collectAdmissions(
  forest: IForest,
  directRoots: ReadonlySet<string>,
  records: ReadonlySet<IRecord>,
): IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind>[] {
  if (forest.admissions.size === 0) return [];
  const tainted: Set<string> = new Set();
  for (const key of directRoots)
    if (forest.admissions.has(key)) tainted.add(key);
  if (records.size > 0 && tainted.size < forest.admissions.size) {
    const emptyHidden: ReadonlySet<string> = new Set();
    const seen: Map<ReadonlySet<string>, Set<IRecord>> = new Map();
    let scopes: Map<string, ReadonlySet<string>> | undefined;
    const visit = (record: IRecord, hidden: ReadonlySet<string>): void => {
      if (tainted.size === forest.admissions.size) return;
      let walked: Set<IRecord> | undefined = seen.get(hidden);
      if (walked === undefined) {
        walked = new Set();
        seen.set(hidden, walked);
      }
      if (walked.has(record)) return;
      walked.add(record);
      for (let i: number = 0; i < record.edges.length; ++i) {
        const edge = record.edges[i]!;
        if (edge.type === "record") {
          let nextHidden: ReadonlySet<string> = hidden;
          if (edge.inner.length > 0) {
            const added: string[] = [];
            for (let j: number = 0; j < edge.inner.length; ++j) {
              const key: string = edge.inner[j]!.key;
              if (!hidden.has(key)) added.push(key);
            }
            if (added.length > 0) {
              scopes ??= new Map();
              const combined: readonly string[] =
                hidden.size === 0 && added.length === 1
                  ? added
                  : [...new Set([...hidden, ...added])].sort((a, b) =>
                      a === b ? 0 : a < b ? -1 : 1,
                    );
              const scopeKey: string = JSON.stringify(combined);
              let scope: ReadonlySet<string> | undefined = scopes.get(scopeKey);
              if (scope === undefined) {
                scope = new Set(combined);
                scopes.set(scopeKey, scope);
              }
              nextHidden = scope;
            }
          }
          visit(edge.record, nextHidden);
          continue;
        }
        if (edge.root !== undefined) {
          if (
            !hidden.has(edge.root) &&
            !edge.inner.some((one) => one.key === edge.root) &&
            forest.admissions.has(edge.root)
          )
            tainted.add(edge.root);
        } else if (edge.mode === "index") {
          const group = forest.collections.get(edge.collection);
          if (group !== undefined) {
            for (const member of group.members.values()) {
              const key: string = rootKey(
                forest.kinds,
                member.scope[0] ?? member,
              );
              if (
                !hidden.has(key) &&
                !edge.inner.some((one) => one.key === key) &&
                forest.admissions.has(key)
              )
                tainted.add(key);
            }
          }
        }
      }
    };
    for (const record of records) {
      visit(record, emptyHidden);
      if (tainted.size === forest.admissions.size) break;
    }
  }
  if (tainted.size === 0) return [];
  const findings: IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind>[] = [];
  for (const key of tainted) {
    const own = forest.admissions.get(key);
    if (own !== undefined) findings.push(...structuredClone(own));
  }
  return findings;
}
