import type { IAutoMovieDetailedMeshRayHit } from "./IAutoMovieDetailedMeshRayHit";
import type { IAutoMovieMeshRayCaster } from "./IAutoMovieMeshRayCaster";
import type { IAutoMovieMeshRayQueryOptions } from "./IAutoMovieMeshRayQueryOptions";

/** Detailed queries use the same closed metre interval as nearestHit. */
export interface IAutoMovieDetailedMeshRayCaster extends IAutoMovieMeshRayCaster {
  /** Caller-owned nearest intersection. Equal travel selects the lowest ordinal. */
  nearestDetailed: (
    origin: readonly number[],
    direction: readonly number[],
    maximum: number,
    minimum?: number,
    options?: IAutoMovieMeshRayQueryOptions,
  ) => IAutoMovieDetailedMeshRayHit | null;

  /** All intersections by distance then ordinal, including coincident faces. */
  allHits: (
    origin: readonly number[],
    direction: readonly number[],
    maximum: number,
    minimum?: number,
    options?: IAutoMovieMeshRayQueryOptions,
  ) => IAutoMovieDetailedMeshRayHit[];
}
