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
   * Wall-clock milliseconds of each family pipeline — the swept, domed and
   * folded probes and the final part build — inside `constructionFrom`, one
   * entry per `leaf` completion keyed by the family's chain name.
   */
  readonly families: {
    readonly family: string;
    readonly milliseconds: number;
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

  /**
   * Eye globes reflected from the positive realization across `eyePieces`
   * instead of realized independently.
   */
  eyeGlobesReflected: number;
}
