import type { IHumanSkinSketch } from "../../profile-loft/IHumanSkinSketch";
import type { HumanStageWitnessStage } from "./HumanStageWitnessStage";
import type { IHumanStageMeshReport } from "./IHumanStageMeshReport";
import type { IHumanStageWitnessFinding } from "./IHumanStageWitnessFinding";
import type { IHumanStageWitnessMesh } from "./IHumanStageWitnessMesh";
import type { IHumanStageWitnessSpec } from "./IHumanStageWitnessSpec";
import { inspectHumanSketchStage } from "./inspectHumanSketchStage";
import { inspectHumanStageMesh } from "./inspectHumanStageMesh";

const STAGE_ORDER: readonly HumanStageWitnessStage[] = [
  "analyticSection",
  "sampledRing",
  "isolatedLoft",
  "rawAssembly",
  "outerSkin",
  "sealedTrimmed",
  "packedRest",
  "recoveredArchive",
];

/**
 * Evaluate independent physical witnesses across an ordered Human construction
 * pipeline and locate the earliest stage, side, feature and finding where a
 * defect appears.
 */
export function compareHumanStages(
  stages: {
    readonly analyticSection?: Readonly<Record<string, IHumanSkinSketch>>;
    readonly sampledRing?: Readonly<Record<string, IHumanSkinSketch>>;
    readonly isolatedLoft?: IHumanStageWitnessMesh;
    readonly rawAssembly?: IHumanStageWitnessMesh;
    readonly outerSkin?: IHumanStageWitnessMesh;
    readonly sealedTrimmed?: IHumanStageWitnessMesh;
    readonly packedRest?: IHumanStageWitnessMesh;
    readonly recoveredArchive?: IHumanStageWitnessMesh;
  },
  spec: IHumanStageWitnessSpec,
  options?: {
    readonly mirrored?: ReadonlySet<string>;
    readonly cavities?: ReadonlySet<string>;
  },
): {
  readonly earliestFailure: IHumanStageWitnessFinding | null;
  readonly reports: readonly IHumanStageMeshReport[];
  readonly findings: readonly IHumanStageWitnessFinding[];
} {
  const reports: IHumanStageMeshReport[] = [];
  const findings: IHumanStageWitnessFinding[] = [];
  let previousMeshStage: { readonly stage: HumanStageWitnessStage; readonly mesh: IHumanStageWitnessMesh } | null =
    null;

  for (let i: number = 0; i < STAGE_ORDER.length; ++i) {
    const stage: HumanStageWitnessStage = STAGE_ORDER[i]!;
    if (stage === "analyticSection" || stage === "sampledRing") {
      const sketches = stages[stage];
      if (sketches === undefined) continue;
      const report: IHumanStageMeshReport = inspectHumanSketchStage(
        stage,
        sketches,
        spec,
        options,
      );
      reports.push(report);
      findings.push(...report.findings);
      continue;
    }
    const mesh: IHumanStageWitnessMesh | undefined = stages[stage];
    if (mesh === undefined) continue;
    const report: IHumanStageMeshReport = inspectHumanStageMesh(stage, mesh, spec);
    const stageFindings: IHumanStageWitnessFinding[] = [...report.findings];

    if (
      previousMeshStage !== null &&
      spec.stageDriftTolerance !== undefined &&
      isSameRetentionChain(previousMeshStage.stage, stage)
    ) {
      const drift = measureVertexDrift(
        previousMeshStage.mesh.positions,
        mesh.positions,
      );
      if (drift.maxDrift > spec.stageDriftTolerance) {
        stageFindings.push({
          stage,
          kind: "stageDrift",
          side: drift.side,
          feature: `${previousMeshStage.stage}->${stage}`,
          detail: `Physical vertex drift between ${previousMeshStage.stage} and ${stage} reached ${(drift.maxDrift * 1000).toFixed(4)} mm (limit ${(spec.stageDriftTolerance * 1000).toFixed(4)} mm).`,
          measured: drift.maxDrift,
          limit: spec.stageDriftTolerance,
        });
      }
    }

    reports.push({ ...report, findings: stageFindings });
    findings.push(...stageFindings);
    previousMeshStage = { stage, mesh };
  }

  return {
    earliestFailure: findings[0] ?? null,
    reports,
    findings,
  };
}

function isSameRetentionChain(
  prev: HumanStageWitnessStage,
  next: HumanStageWitnessStage,
): boolean {
  return (
    (prev === "outerSkin" && next === "sealedTrimmed") ||
    (prev === "sealedTrimmed" && next === "packedRest") ||
    (prev === "packedRest" && next === "recoveredArchive")
  );
}

function measureVertexDrift(
  before: ArrayLike<number>,
  after: ArrayLike<number>,
): { readonly maxDrift: number; readonly side: "left" | "right" | "midline" } {
  const count: number = Math.min(
    Math.floor(before.length / 3),
    Math.floor(after.length / 3),
  );
  let maxDrift: number = 0;
  let worstZ: number = 0;
  for (let v: number = 0; v < count; ++v) {
    const dx: number = after[3 * v]! - before[3 * v]!;
    const dy: number = after[3 * v + 1]! - before[3 * v + 1]!;
    const dz: number = after[3 * v + 2]! - before[3 * v + 2]!;
    const d: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (d > maxDrift) {
      maxDrift = d;
      worstZ = after[3 * v + 2]!;
    }
  }
  const side: "left" | "right" | "midline" =
    worstZ < -1e-4 ? "left" : worstZ > 1e-4 ? "right" : "midline";
  return { maxDrift, side };
}
