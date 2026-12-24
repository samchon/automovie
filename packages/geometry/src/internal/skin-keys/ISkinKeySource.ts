import type {
  IAutoMovieHelperBone,
  IAutoMovieMesh,
  IAutoMovieResolvedBone,
} from "@automovie/interface";

import type { IImplicitRegionIndex } from "../implicit-surface/IImplicitRegionIndex";

/** Everything the surface of one skin depends on besides its pose. */
export interface ISkinKeySource {
  /** The skin at rest, with its contact, strain or correctives. */
  readonly mesh: IAutoMovieMesh;

  /** The rest bones the skin is bound to. */
  readonly rest: readonly IAutoMovieResolvedBone[];

  /** The skeleton's helpers. Absent where `rest` holds every link. */
  readonly helpers?: readonly IAutoMovieHelperBone[] | undefined;

  /** Vertices whose position or normal the correctives can change, increasing. */
  readonly reach: Int32Array;

  /** Unit rest normals as they are drawn, xyz per vertex. */
  readonly shading: ArrayLike<number>;

  /** The contact's regions as this thread has prepared them already. */
  readonly index?: IImplicitRegionIndex;

  /**
   * Whether another thread prepares the same regions from `mesh`. The regions of
   * an edited shape were carried over from the shape they were fitted to.
   */
  readonly portable: boolean;
}
