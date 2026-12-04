import type { IAutoMovieViewPart } from "@automovie/interface";

import type { IHumanNativeSourceSampling } from "./IHumanNativeSourceSampling";

/** Both named sides use their own complete source and axis, without canonical reconstruction. */
export interface IHumanNativeSourceSpec {
  /** Invocation-owned complete sources, including each actual reflected name. */
  sources: ReadonlyMap<string, IAutoMovieViewPart>;
  /** Nonidentity path sampling only; absence preserves the requested/cap grid. */
  sampling?: IHumanNativeSourceSampling;
}
