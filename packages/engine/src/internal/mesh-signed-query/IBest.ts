import type { IAutoMovieSignedMeshQueryHit } from "@automovie/interface";

import type { ISignedMeshNormal } from "./ISignedMeshNormal";
import type { ITriangle } from "./ITriangle";

/*
 * The running nearest feature of one query, rewritten in place as it improves:
 * the owning triangle and its ordinal (Infinity before any), the nearest point,
 * the feature's unnormalized pseudonormal, the squared distance, which feature
 * it is, and whether it lies on an open sheet's rim.
 */
export interface IBest {
  /*
   * Immutable triangle seed measured at this call's current point, if any.
   */
  seed: ITriangle | undefined;
  hit: ITriangle | undefined;
  point: number[];
  normal: ISignedMeshNormal | undefined;
  distance2: number;
  triangle: number;
  feature: IAutoMovieSignedMeshQueryHit["feature"];
  boundary: boolean;
}
