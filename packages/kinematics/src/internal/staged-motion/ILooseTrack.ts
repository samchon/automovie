import type { AutoMovieGeometryLooseSiteOperations } from "@automovie/geometry";
import type { AutoMovieCompilerSide, IAutoMovieResolvedFrameLoose } from "@automovie/interface";

import type { ILooseSpan } from "./ILooseSpan";

/** One site on a loose part, followed through all that happens to the part. */
export interface ILooseTrack {
  /** Number of the body. */
  readonly body: number;

  /** The frames that stand on this site. */
  readonly frames: readonly IAutoMovieResolvedFrameLoose[];

  /** The blocks of the part in the order of time. */
  readonly blocks: readonly ILooseSpan[];

  /** What is read of each block, `null` where nothing at the site is left. */
  readonly sites: readonly (AutoMovieGeometryLooseSiteOperations.ILooseSite | null)[];

  /** Site and change in its weights where a hold slides along a cord. */
  readonly slide?: (block: number, second: number, side: AutoMovieCompilerSide) => {
    readonly site: AutoMovieGeometryLooseSiteOperations.ILooseSite;
    readonly rates: Float64Array;
  } | null;
}
