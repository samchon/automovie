import type {
  IAutoMovieMeshContact,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { IImplicitRegionIndex } from "./IImplicitRegionIndex";

/** A contact together with the shape that its regions were fitted to. */
export interface IFittedContact {
  /** The contact with its fitted regions. */
  readonly contact: IAutoMovieMeshContact;

  /** The rest positions they were fitted to, `[x, y, z, ...]` in metres. */
  readonly positions: ArrayLike<number>;

  /** The links at rest. */
  readonly rest: readonly IAutoMovieResolvedBone[];

  /** The queries of the regions on that shape. */
  readonly index: IImplicitRegionIndex;
}
