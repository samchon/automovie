/**
 * Opt-in deterministic per-evaluation work counters emitted for one
 * `IHumanParametricShapeEvaluator.evaluate` call (#5154).
 *
 * Collected only when `IHumanParametricShapeRequest.onDiagnostics` is
 * supplied; omitted callbacks incur zero diagnostic allocations or overhead.
 */
export interface IHumanParametricShapeDiagnostics {
  /** True when both shape and skeleton reproduced the exact neutral identity. */
  readonly identity: boolean;

  /** True when at least one master vertex position moved away from neutral. */
  readonly shapeChanged: boolean;

  /** True when live skeleton frames or Mode-B joint offsets differed from neutral. */
  readonly skeletonChanged: boolean;

  /** True when `nativeFields` was adapted through the closed-form native Mode-A adapter. */
  readonly nativeAdapted: boolean;

  /** Number of non-verbatim Mode-A owners evaluated this frame. */
  readonly modeAOwnersEvaluated: number;

  /** Number of Mode-A owners that took the exact neutral verbatim copy fast path. */
  readonly modeAOwnersVerbatim: number;

  /** Number of unique Mode-A material stations evaluated via `axis.at(s)` and `scale(s)`. */
  readonly modeAStationsEvaluated: number;

  /** Number of Mode-A covered vertices whose evaluated position differed from neutral. */
  readonly modeAVerticesWritten: number;

  /** Number of port-band bridged vertices that received nonzero blended displacement. */
  readonly portBandVerticesBlended: number;

  /** Number of Mode-B basis components with nonzero weight applied this frame. */
  readonly modeBComponentsActive: number;

  /** Number of triangles accumulated for area-weighted normal recomputation (`0` on identity). */
  readonly normalTrianglesAccumulated: number;

  /** Number of vertices normalized for area-weighted normal recomputation (`0` on identity). */
  readonly normalVerticesNormalized: number;

  /** Number of active morph vertices whose live 2D deformation gradient was evaluated (`0` on identity). */
  readonly morphActiveVerticesEvaluated: number;

  /** Number of morph targets reconstructed from TBN coordinates (`0` on identity). */
  readonly morphTargetsReconstructed: number;

  /** Total morph target entries reconstructed from TBN coordinates (`0` on identity). */
  readonly morphEntriesReconstructed: number;

  /** True when humanoid bone rest transforms were resynchronized (`false` on cached neutral reuse). */
  readonly skeletonResynced: boolean;
}
