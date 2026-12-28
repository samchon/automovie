import type { IAutoMovieResolvedStatement } from "@automovie/interface";

import { addressKey } from "../staging-reading/addressKey";

/** Cached map from `addressKey(statement.address)` to indices of relation statements. */
const RELATION_INDEX: WeakMap<
  readonly IAutoMovieResolvedStatement[],
  ReadonlyMap<string, readonly number[]>
> = new WeakMap();

/**
 * Look up relation statement indices by `addressKey(statement.address)` without recomputing keys for
 * non-relation statements or re-scanning the entire staging on every update.
 */
export function relationAddressIndex(
  statements: readonly IAutoMovieResolvedStatement[],
): ReadonlyMap<string, readonly number[]> {
  let index = RELATION_INDEX.get(statements);
  if (index !== undefined) return index;
  const built: Map<string, number[]> = new Map();
  for (let i = 0; i < statements.length; ++i) {
    const one = statements[i]!;
    if (one.statement.type !== "relation") continue;
    const key: string = addressKey(one.address);
    const list = built.get(key);
    if (list === undefined) built.set(key, [i]);
    else list.push(i);
  }
  RELATION_INDEX.set(statements, built);
  return built;
}

/**
 * Share an existing relation address index with a cloned statements array whose addresses and
 * statement types at every index are unchanged.
 */
export function shareRelationAddressIndex(
  statements: readonly IAutoMovieResolvedStatement[],
  index: ReadonlyMap<string, readonly number[]>,
): void {
  RELATION_INDEX.set(statements, index);
}
