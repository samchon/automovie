import type { IRealizationPhaseProfile } from "./IRealizationPhaseProfile";

/**
 * Per-family exclusive timings and operation counts inside `realizeConstruction`.
 *
 * Keyed by face or construction node name so leaf lofting, joins, trims,
 * display-grid resampling, and meshing roll up to one owner without double
 * counting.
 */
export interface IRealizationFamilyProfile {
  /** Face, operator node, or construction owner name. */
  readonly family: string;

  /** Most specific owner category observed for this family. */
  kind: string;

  /** Exclusive wall-clock milliseconds attributed to this family across phases. */
  exclusiveMs: number;

  /** Per-phase exclusive timings attributed to this family. */
  readonly phases: Record<string, IRealizationPhaseProfile>;

  /** Number of `AutoMovieGeometryViewLoft.create` calls executed for this family. */
  loftsCreated: number;

  /** Number of pre-lofted entries reused from `props.lofts` for this family. */
  loftsReused: number;

  /** Station count produced before optional `props.grid` thinning. */
  stationsIn: number;

  /** Station count retained after optional `props.grid` thinning. */
  stationsOut: number;

  /** Phase count produced before optional `props.grid` resampling. */
  phasesIn: number;

  /** Phase count retained after optional `props.grid` resampling. */
  phasesOut: number;

  /** Boundary and hole cycle count present when drawing this face. */
  cycles: number;

  /** Mesh vertices appended while drawing this face. */
  verticesAdded: number;

  /** Mesh triangles emitted while drawing this face. */
  trianglesEmitted: number;

  /** Seed searches executed for this operator. */
  seedCalls: number;

  /** Intersection curve traces executed for this operator. */
  traceCalls: number;

  /** `solidRailExplain` misses executed for this operator. */
  railExplainCalls: number;

  /** `solidRailExplain` memoization hits reused for this operator. */
  railExplainCacheHits: number;

  /** `solidJoinRibbons` evaluations executed for this operator. */
  ribbonCalls: number;

  /** `solidRailExplain` misses triggered inside `solidJoinNormalCheck`. */
  normalCheckRailCalls: number;

  /** `solidJoinRibbons` evaluations triggered inside `solidJoinNormalCheck`. */
  normalCheckRibbonCalls: number;

  /** Width-clamping retry steps executed inside `solidJoinClampCreate`. */
  clampSteps: number;
}
