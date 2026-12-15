/**
 * Opt-in deterministic preparation-time structural and work counters emitted
 * once by `prepareHumanParametricShape` (#5154).
 *
 * Collected only when `IHumanParametricShapeInput.onPrepareDiagnostics` is
 * supplied; omitted callbacks incur zero extra work.
 */
export interface IHumanParametricShapePrepareDiagnostics {
  /** Total fixed master mesh vertex count. */
  readonly vertexCount: number;

  /** Total fixed master mesh triangle count. */
  readonly triangleCount: number;

  /** Number of served Mode-A wall owner families. */
  readonly modeAOwnerCount: number;

  /** Number of master vertices directly covered by Mode A. */
  readonly modeACoveredVertices: number;

  /** Total deduplicated material stations across all Mode-A owners. */
  readonly modeAUniqueStations: number;

  /** Number of Mode-A owners whose station domain was recovered via geometric search. */
  readonly modeARecoveredDomains: number;

  /** Number of uncovered master vertices bridged by C2 quintic Hermite port-band blending. */
  readonly portBandBridgedVertices: number;

  /** Number of Mode-B linear shape-basis components loaded. */
  readonly modeBComponentCount: number;

  /** Number of tangent-frame transported morph targets prepared. */
  readonly morphTargetCount: number;

  /** Number of unique master vertices in the union support of transported morph targets. */
  readonly morphActiveVertices: number;

  /** Total target entries across all prepared morph targets. */
  readonly morphTotalEntries: number;
}
