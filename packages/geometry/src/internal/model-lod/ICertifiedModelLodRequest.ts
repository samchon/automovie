import type { IAutoMovieModel } from "@automovie/interface";

/** Input for preparing camera-independent certified geometric LOD tiers of a model. */
export interface ICertifiedModelLodRequest {
  readonly model: IAutoMovieModel;
  /** Target geometric surface error thresholds (model units, positive). */
  readonly errors: readonly number[];
  /** Expected reuse count; when below `minUses`, preparation skips reduction cleanly. */
  readonly expectedUses: number;
  /** Minimum reuse count required for profitable LOD generation (defaults to 2). */
  readonly minUses?: number;
  /** Optional per-part locked vertex indices (contacts, identifiers, authored creases). */
  readonly lockedVerticesByPart?: Readonly<Record<string, Iterable<number>>>;
  /** Optional per-part triangle group/material ids for seam locking. */
  readonly faceGroupsByPart?: Readonly<Record<string, ArrayLike<number>>>;
}
