import type {
  IAutoMovieMesh,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { IImplicitRegionIndex } from "../implicit-surface/IImplicitRegionIndex";

/** Everything the surface of one skin depends on besides its pose. */
export interface ISkinSource {
  /** The skin at rest, with its contact, strain or correctives. */
  readonly mesh: IAutoMovieMesh;

  /** The links at rest that the skin is bound to. */
  readonly rest: readonly IAutoMovieResolvedBone[];

  /** Vertices whose position or normal the correctives can change, increasing. */
  readonly reach: Int32Array;

  /** Seam representatives already computed for reach. */
  readonly smooth?: Int32Array;

  /** The queries of the contact's regions, when it has any. */
  readonly index?: IImplicitRegionIndex;
}
