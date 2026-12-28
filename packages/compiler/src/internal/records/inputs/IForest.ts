import type { DeclarationKinds } from "./DeclarationKinds";
import type { IBrands } from "./IBrands";
import type { ICollection } from "./ICollection";
import type { IRoot } from "./IRoot";

/**
 * All declarations at one moment, with inline ones laid over them.
 *
 * Its content never changes. `overlays` and `used` only remember which forests
 * were laid over it.
 */
export interface IForest {
  /** The kinds that the session takes. */
  readonly kinds: DeclarationKinds;

  /** Optional host-injected brand tests for non-throwing plain-shape checks. */
  readonly brands?: IBrands;

  /** A number that no other forest of the session has. */
  readonly stamp: number;

  /**
   * Highest forest stamp at which any declaration of durability >= tier changed
   * (`[low, medium, high]`). Enables O(1) validation of unchanged asset subgraphs.
   */
  readonly changedAt: readonly [number, number, number];

  /** Accepted edits of the entry. It is told to observers and decides nothing. */
  readonly revision: number;
  readonly roots: ReadonlyMap<string, IRoot>;
  readonly collections: ReadonlyMap<string, ICollection>;
  readonly bytes: number;

  /** Forests that lie over this one, by the content of what was added. */
  readonly overlays: Map<string, IForest>;

  /** Most recently used overlay of each root, while that overlay lives. */
  latest?: Map<string, IForest>;

  /** Number of the last request that used this forest as an overlay. */
  used: number;
}
