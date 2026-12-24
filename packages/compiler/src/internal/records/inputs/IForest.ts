import type { DeclarationKinds } from "./DeclarationKinds";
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

  /** A number that no other forest of the session has. */
  readonly stamp: number;

  /** Accepted edits of the entry. It is told to observers and decides nothing. */
  readonly revision: number;
  readonly roots: ReadonlyMap<string, IRoot>;
  readonly collections: ReadonlyMap<string, ICollection>;
  readonly bytes: number;

  /** Forests that lie over this one, by the content of what was added. */
  readonly overlays: Map<string, IForest>;

  /** Number of the last request that used this forest as an overlay. */
  used: number;
}
