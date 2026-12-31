import type {
  AutoMovieCompilerFindingKind,
  IAutoMovieCompilerFinding,
} from "@automovie/interface";

import type { DeclarationKinds } from "./DeclarationKinds";
import type { IBrands } from "./IBrands";
import type { ICollection } from "./ICollection";
import type { IRoot } from "./IRoot";

/**
 * All declarations at one moment, with inline ones laid over them.
 *
 * Its content never changes. Overlay and job lifetimes belong to this
 * generation and never transfer to the next one.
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
  readonly roots: ReadonlyMap<string, IRoot> & {
    /** The persistent index preserves these ordinals across replacements. */
    readonly positions?: ReadonlyMap<string, number>;
  };
  readonly collections: ReadonlyMap<string, ICollection>;
  readonly bytes: number;

  /** Admission errors carried by retained or partially-admitted roots, keyed by root key. */
  readonly admissions: ReadonlyMap<
    string,
    readonly IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind>[]
  >;

  /** Latest overlay by root key, earlier versions by a hash prefixed with #. */
  readonly overlays: Map<string, IForest>;

  /** The only input added by this overlay. Its inherited roots belong to the base. */
  readonly overlayRoot?: IRoot;

  /** Editing this forest disconnects its job subscribers. Pins retain the data. */
  jobs?: AbortController;
  /** A fresh token on every observed change, even when the digest reverts. */
  production?: { readonly digest: string };

  /** Number of the last request that used this forest as an overlay. */
  used: number;
}
