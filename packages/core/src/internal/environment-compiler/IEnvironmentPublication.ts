import type { IAutoMovieTransform } from "@automovie/interface";

import type { IEnvironmentForm } from "./IEnvironmentForm";

/** What an environment's entries computed, in the order of publication. */
export interface IEnvironmentPublication {
  /** The environment's id. */
  readonly id: string;

  /** Every anchor's world frame by its name. */
  readonly anchors: ReadonlyMap<string, IAutoMovieTransform>;

  /** Every entry's form by the entry's id. */
  readonly forms: ReadonlyMap<string, IEnvironmentForm>;
}
