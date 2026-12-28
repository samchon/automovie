import type { IReadScope } from "./IReadScope";
import type { IStore } from "./IStore";
import type { IForest } from "./inputs/IForest";

/**
 * Whether every transitive root and unrooted collection in `scope` still maps to
 * the exact same object identity in `forest`.
 */
export function scopeHolds(
  store: IStore,
  scope: IReadScope,
  forest: IForest,
): boolean {
  const { identities }: IStore = store;
  const { roots, collections }: IReadScope = scope;
  for (let i: number = 0; i < roots.length; ++i) {
    const [key, expected] = roots[i]!;
    const current: object | undefined = forest.roots.get(key);
    const actual: number | undefined = current === undefined ? 0 : identities.get(current);
    if (actual !== expected) return false;
  }
  for (let i: number = 0; i < collections.length; ++i) {
    const [key, expected] = collections[i]!;
    const current: object | undefined = forest.collections.get(key);
    const actual: number | undefined = current === undefined ? 0 : identities.get(current);
    if (actual !== expected) return false;
  }
  return true;
}
