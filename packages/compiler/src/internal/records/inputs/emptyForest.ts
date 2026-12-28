import type { DeclarationKinds } from "./DeclarationKinds";
import type { IBrands } from "./IBrands";
import type { IForest } from "./IForest";

/** An entry in which nothing was declared yet. */
export function emptyForest(
  kinds: DeclarationKinds,
  stamp: number,
  brands?: IBrands,
): IForest {
  return {
    kinds,
    ...(brands && { brands }),
    stamp,
    changedAt: [stamp, stamp, stamp],
    revision: 0,
    roots: new Map(),
    collections: new Map(),
    bytes: 0,
    admissions: new Map(),
    overlays: new Map(),
    used: 0,
  };
}
