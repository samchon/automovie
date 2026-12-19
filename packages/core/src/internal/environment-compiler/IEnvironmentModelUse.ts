import type { IAutoMovieEnvironmentModelSource } from "@automovie/interface";

import type { IEnvironmentModeled } from "./IEnvironmentModeled";

/** A model source that a content reads, with what it reads as. */
export interface IEnvironmentModelUse {
  /** The source, with a declaration's id left out, as the entry gives it. */
  readonly source: IAutoMovieEnvironmentModelSource;

  /** The source's {@link hashEnvironmentValue}. */
  readonly hash: number;

  /** What the source reads as. */
  readonly modeled: IEnvironmentModeled;
}
