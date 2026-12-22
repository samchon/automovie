/**
 * Aggregate operation and geometry counters collected during one opt-in
 * `realizeConstruction` profile run.
 */
export interface IRealizationCounters {
  /** Total body faces realized before publication. */
  faces: number;

  /** `AutoMovieGeometryViewLoft.create` calls executed on cache miss. */
  loftsCreated: number;

  /** Pre-lofted results reused from `props.lofts`. */
  loftsReused: number;

  /** Merge join nodes visited. */
  merges: number;

  /** Difference join nodes visited. */
  diffs: number;

  /** Trim nodes visited. */
  trims: number;

  /** Port nodes visited (excluding fallback contact ports). */
  ports: number;

  /** Fallback contact ports attempted after a join returned no blend. */
  contactPorts: number;

  /** Split nodes visited. */
  splits: number;

  /** Continuation nodes visited. */
  continuations: number;

  /** Profile nodes visited. */
  profiles: number;

  /** `createConstructionSeeds` invocations. */
  seedCalls: number;

  /** `solidIntersectionTrace` invocations across join and clamp paths. */
  traceCalls: number;

  /** `solidRailExplain` cache-miss evaluations across all joins. */
  railExplainCalls: number;

  /** `solidRailExplain` cache hits across all joins. */
  railExplainCacheHits: number;

  /** `solidJoinRibbons` evaluations across all joins. */
  ribbonCalls: number;

  /** `solidJoinNormalCheck` invocations. */
  normalCheckCalls: number;

  /** `solidRailExplain` misses triggered inside `solidJoinNormalCheck`. */
  normalCheckRailCalls: number;

  /** `solidJoinRibbons` evaluations triggered inside `solidJoinNormalCheck`. */
  normalCheckRibbonCalls: number;

  /** Width-clamping retry steps executed inside `solidJoinClampCreate`. */
  clampSteps: number;

  /** Co-normal fold checks (`solidBodyMergeReverses`) executed. */
  mergeReverseChecks: number;

  /** Co-normal projected-lean retries executed in `solidBodyMergeMerge`. */
  mergeReverseRetries: number;

  /** Body faces resampled or thinned by `props.grid`. */
  gridFacesResampled: number;

  /** Body faces drawn by `solidBodyDraw`. */
  meshFacesDrawn: number;

  /** Faces entering `solidMeshPlanTriangulate`. */
  meshPlanTriangulateCalls: number;

  /** Fairing regions submitted to `fairSolidMesh`. */
  fairRegions: number;

  /** Free vertices moved by `fairSolidMesh`. */
  fairVerticesMoved: number;

  /** Total vertices emitted into the final mesh (`0` when `skin: false`). */
  verticesTotal: number;

  /** Total triangles emitted into the final mesh (`0` when `skin: false`). */
  trianglesTotal: number;
}
