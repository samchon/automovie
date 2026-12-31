import type { IAutoMovieModel } from "@automovie/interface";

/** Input for preparing a camera-independent baked image proxy source descriptor (#8764). */
export interface IProxySourceRequest {
  readonly model: IAutoMovieModel;
  /** Expected number of beauty draws sharing one baked proxy. */
  readonly expectedUses: number;
  /** Minimum reuse count required before baking can be considered (defaults to 4). */
  readonly minUses?: number;
  /** Estimated bytes for baking + atlas storage + upload of one proxy card/atlas slice. */
  readonly estimatedBakeBytes: number;
  readonly estimatedAtlasBytes: number;
  readonly estimatedUploadBytes?: number;
  /** Optional reduced-mesh geometry bytes when comparing proxy cost against an already-reduced LOD. */
  readonly referenceGeometryBytes?: number;
}
