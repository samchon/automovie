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
  "posedSkin",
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
    readonly posedSkin?: IHumanStageWitnessMesh;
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
      const drift = measureVertexDrift(previousMeshStage.mesh, mesh);
      if (drift.missing > 0) {
        stageFindings.push({
          stage, kind: "missingRow", side: drift.side,
          feature: `${previousMeshStage.stage}->${stage}`,
          detail: `${drift.missing} referenced physical rows lack a partner between retained stages.`,
          measured: drift.missing, limit: 0,
        });
      }
      if (drift.maxDrift > spec.stageDriftTolerance) {
        stageFindings.push({
          stage,
          kind: "stageDrift",
          side: drift.driftSide,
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
  before: IHumanStageWitnessMesh,
  after: IHumanStageWitnessMesh,
) {
  // A trim can change row order or remove unused points. Distinct chart
  // copies of a referenced row must each agree with the physical point.
  const rows = (mesh: IHumanStageWitnessMesh): Map<number, number> => {
    const result = new Map<number, number>();
    for (let i = 0; i < mesh.indices.length; ++i) {
      const v = mesh.indices[i]!;
      result.set(mesh.physicalVertices?.[v] ?? v, v);
    }
    return result;
  };
  const from = rows(before);
  const to = rows(after);
  let missing = 0;
  let missingZ = 0;
  let maxDrift: number = 0;
  let worstZ: number = 0;
  for (const [mesh, other, own, opposite] of [
    [before, after, from, to], [after, before, to, from],
  ] as const) {
    for (const [id, v] of own) {
      if (!opposite.has(id) && missing++ === 0) missingZ = mesh.positions[3 * v + 2]!;
    }
    for (const v of new Set(Array.from(mesh.indices))) {
      const u = opposite.get(mesh.physicalVertices?.[v] ?? v);
      if (u === undefined) continue;
      const a = 3 * v;
      const b = 3 * u;
      const dx = mesh.positions[a]! - other.positions[b]!;
      const dy = mesh.positions[a + 1]! - other.positions[b + 1]!;
      const dz = mesh.positions[a + 2]! - other.positions[b + 2]!;
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d > maxDrift) {
        maxDrift = d;
        worstZ = mesh.positions[a + 2]!;
      }
    }
  }
  const side = (z: number): "left" | "right" | "midline" =>
    z < -1e-4 ? "left" : z > 1e-4 ? "right" : "midline";
  return { maxDrift, missing, side: side(missingZ), driftSide: side(worstZ) };
}
