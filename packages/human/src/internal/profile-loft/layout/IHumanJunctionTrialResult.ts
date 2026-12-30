import type { IHumanStageMeshReport } from "../../test/stage-witness/IHumanStageMeshReport";
import type { HumanJunctionBuildVariant } from "./HumanJunctionBuildVariant";
import type { HumanJunctionKind } from "./HumanJunctionKind";

/** Quantitative comparison record for one surface representation on one Human junction fixture. */
export interface IHumanJunctionTrialResult {
  readonly kind: HumanJunctionKind;
  readonly variant: HumanJunctionBuildVariant;
  readonly method: "control-loft" | "direct-patch" | "subdivision-cage";
  readonly qualified: boolean;
  readonly rejectionReasons: readonly string[];
  readonly usedFallback: boolean;
  readonly fallbackMode: "none" | "whole-control" | "local-patch";
  readonly fallbackSupportBoxM: readonly [number, number, number, number, number, number] | null;
  readonly stageReport: IHumanStageMeshReport;
  readonly maxHeldOutErrorMm: number;
  readonly rmsHeldOutErrorMm: number;
  /** Maximum |exactSignedDistance(closestMeshPoint)| across held-out probes (mm). */
  readonly maxLawResidualMm: number;
  readonly interiorControlsValid: boolean;
  /** Discrete triangle dihedral across non-crease shared borders (includes chord faceting). */
  readonly maxSmoothSeamAngleDeg: number;
  /** Analytic cross-seam tangent-plane angle mismatch across non-crease shared borders. */
  readonly maxSmoothTangentGapDeg: number;
  readonly maxExtraordinaryDihedralDeg: number;
  readonly extraordinaryVertexCount: number;
  readonly initialShrinkageMm: number;
  readonly finalLimitErrorMm: number;
  readonly fitIterations: number;
  readonly fitConverged: boolean;
  readonly contactMarginsDistinct: boolean;
  /** Separated 5-condition contact witness: ownership, physical alias, crossing, passage bridge, clearance. */
  readonly contactReport: {
    readonly missingOwner: boolean;
    readonly physicalAlias: boolean;
    readonly geometricCrossing: boolean;
    readonly passageClosure: boolean;
    readonly inadequateClearance: boolean;
    readonly measuredMinGapMm: number | null;
    readonly distalCrossOwnerEdges: number;
    readonly ownerAVertices: number;
    readonly ownerBVertices: number;
    readonly detail: string;
  };
  readonly chartMonotonic: boolean;
  readonly vertexCount: number;
  readonly triangleCount: number;
  /** Like-for-like method-separated work counts (never summed across incomparable units). */
  readonly work: {
    readonly surfaceEvaluations: number;
    readonly limitFitIterations: number;
    readonly contourRestarts: number;
    readonly contourClearRunsFound: number;
    readonly contourClearRunsSpliced: number;
    readonly contourCellsSkipped: number;
    readonly vertexCount: number;
    readonly triangleCount: number;
    readonly allocatedBytes: number;
  };
  readonly allocatedBytes: number;
  readonly contourRestarts: number;
  readonly positions: Float64Array;
  readonly indices: Uint32Array;
  readonly owners: Int32Array;
  readonly charts: Float64Array;
  readonly physicalVertices: Int32Array;
}
