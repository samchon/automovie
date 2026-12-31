import type {
  AutoMovieCompilerFindingKind,
  IAutoMovieCompilerFinding,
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

  /** Where its records stand in the source, and what declares each of them. */
  readonly locations: ReadonlyMap<object, IAutoMovieCompilerLocation>;
  /** Dictionary key positions for locating findings, separate from canonical values. */
  readonly orders?: ReadonlyMap<object, ReadonlyMap<string, number>>;
  readonly scopes: ReadonlyMap<object, readonly IAutoMovieCompilerOwner[]>;

  /** Digest of all source positions, made when it is first asked for. */
  readonly positions: string;

  /** Digest of its kind, its id, its fields and their positions. */
  readonly content: string;
  readonly bytes: number;

  /** True when snapshotting this root emitted neither hard errors nor soft findings. */
  readonly clean: boolean;

  /** Soft admission findings emitted while snapshotting this root, when present. */
  readonly told?: readonly IAutoMovieCompilerFinding<AutoMovieCompilerFindingKind>[];

  /** True when any Map inside this root had input keys out of canonical sorted order. */
  readonly reorderedMap: boolean;
}
