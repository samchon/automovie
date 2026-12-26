import type {
  IAutoMovieCompilerLocation,
  IAutoMovieCompilerOwner,
} from "@automovie/interface";

import type { IMember } from "./IMember";

/** One submitted declaration with everything declared inside it. */
export interface IRoot {
  /** Its name among all roots, as `rootKey` gives it. */
  readonly key: string;
  readonly node: IMember;
  readonly children: readonly IMember[];
  readonly locations: WeakMap<object, IAutoMovieCompilerLocation>;
  readonly scopes: WeakMap<object, readonly IAutoMovieCompilerOwner[]>;

  /** Digest of all source positions. */
  readonly positions: string;

  /** Digest of its kind, its id, its fields and their positions. */
  readonly content: string;
  readonly bytes: number;

  /** True when snapshotting this root emitted neither hard errors nor soft findings. */
  readonly clean: boolean;

  /** True when any Map inside this root had input keys out of canonical sorted order. */
  readonly reorderedMap: boolean;
}
