import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
} from "@automovie/interface";

import type { IRead } from "../records/IRead";

/** What decides whether a stored compilation is still the right one. */
export interface IKeptHead {
  /** Everything that the compile read in the declarations, each place once. */
  readonly inputs: readonly IRead[];

  /** From what the staging went on. Null when nothing went before. */
  readonly join: string | null;

  /** What the motion does not do as declared, placed like the warnings. */
  readonly errors: readonly IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[];

  /** Its warnings, with places from the staging on and none in the source. */
  readonly warnings: readonly IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[];
}
