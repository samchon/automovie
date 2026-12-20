import type { AutoMovieGeometryConstruction } from "@automovie/geometry";

/**
 * Construction instrumentation for the generation pipeline (#5146): pass one
 * record to `assemble`, `constructionFrom`, `eyePieces` and `mouthPieces` and
 * it collects per-stage and per-family wall-clock timings, per-owner vertex
 * and triangle counts, and the reuse counters that evidence the savings.
 *
 * The record is plain mutable data owned by the caller; instrumented entries
 * append in completion order and add no cache, background process or retained
 * handle. Absent the parameter nothing is measured. Timings are diagnostic,
 * never consumed by geometry.
 */
export interface IHumanConstructionProfile {
  /**
   * Wall-clock milliseconds of each instrumented entry point, appended in
   * completion order: `assemble`, `constructionFrom`, `eyePieces`,
   * `mouthPieces`.
   */
  readonly stages: {
    readonly stage: string;
    readonly milliseconds: number;
  }[];

  /**
   * Exclusive wall-clock milliseconds and invocation counts of sub-stages
   * inside `constructionFrom`, subtracting nested child phases so parent and
   * child timings do not double-count.
   */
  readonly phases: Record<
    string,
    {
      readonly exclusiveMs: number;
      readonly calls: number;
    }
  >;

  /**
   * Wall-clock milliseconds and per-pass breakdown of each family pipeline
   * (swept, domed, folded probes and final part build) inside
   * `constructionFrom`, one entry per `leaf` completion keyed by the family's
   * chain name.
   */
  readonly families: {
    readonly family: string;
    readonly milliseconds: number;
    readonly sweptMs?: number;
    readonly domedMs?: number;
    readonly foldedMs?: number;
    readonly partMs?: number;
    readonly stationsIn?: number;
    readonly stationsSwept?: number;
    readonly stationsDomed?: number;
    readonly stationsOut?: number;
    readonly loftsBuilt?: number;
    readonly reusedProbePart?: boolean;
    readonly reusedProbeLoft?: boolean;
    readonly skippedTurnScan?: boolean;
    readonly reusedCluster?: boolean;
  }[];

  /**
   * Vertices and triangles emitted per piece owner across `eyePieces` and
   * `mouthPieces`, appended in emission order.
   */
  readonly pieces: {
    readonly owner: string;
    readonly vertices: number;
    readonly triangles: number;
  }[];

  /**
   * Conic-section resolutions presented to the memoized resolvers of one
   * `constructionFrom`, hits included, aggregated when it returns.
   */
  resolverReads: number;

  /** Of those reads, the stations already resolved. */
  resolverHits: number;

  /** Distinct memoized family resolvers created during `constructionFrom`. */
  uniqueResolvers: number;

  /**
   * View lofts created during `constructionFrom` across probes, digit nails,
   * root registration, trunk, mouth sac and orbital pockets.
   */
  viewLoftsBuilt: number;

  /**
   * Finalized view lofts retained in `declared.lofts` for downstream reuse in
   * realization.
   */
  viewLoftsCached: number;

  /**
   * `AutoMovieHumanRootMerge.register` executions performed on cache miss
   * during `constructionFrom`.
   */
  rootRegisterCalls: number;

  /**
   * `AutoMovieHumanRootMerge.register` lookups served from the call-scoped
   * cache across mirrored sides.
   */
  rootRegisterCacheHits: number;

  /**
   * Digit nail builds executed (`bedded` cache misses) during
   * `constructionFrom`.
   */
  digitNailsBuilt: number;

  /**
   * Digit nail lookups served from the call-scoped cache across mirrored
   * sides.
   */
  digitNailsCacheHits: number;

  /**
   * Eye globes reflected from the positive realization across `eyePieces`
   * instead of realized independently.
   */
  eyeGlobesReflected: number;

  /**
   * Optional per-unit core realization profiles captured during `mouthPieces`
   * (`mouth.arch.upper`, `mouth.arch.lower`, `mouth.tongue`). Populated only
   * when `AutoMovieHumanF1.mouthPieces` runs with an opt-in profile.
   */
  mouthRealizations?: Record<string, AutoMovieGeometryConstruction.IRealizationProfile>;

  /**
   * Optional core realization profile captured for the positive globe inside
   * `AutoMovieHumanF1.eyePieces`. Populated only when an opt-in profile is
   * passed.
   */
  eyeRealization?: AutoMovieGeometryConstruction.IRealizationProfile;

  /**
   * Optional cross-call canonical cluster cache hit/miss counters populated
   * when `AutoMovieHumanF1.constructionFrom` runs with an explicit
   * caller-owned `IHumanConstructionClusterCache`.
   */
  clusterCache?: {
    leafHits: number;
    leafMisses: number;
    nailHits: number;
    nailMisses: number;
    rootRegisterHits: number;
    rootRegisterMisses: number;
    trunkLoftHits: number;
    trunkLoftMisses: number;
    mouthCutHits: number;
    mouthCutMisses: number;
    eyeCutHits: number;
    eyeCutMisses: number;
  };
}
