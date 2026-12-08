import {
  AutoMovieRenderMetric,
  IAutoMovieRenderAnalysisGap,
  IAutoMovieRenderBudget,
  IAutoMovieRenderContributor,
  IAutoMovieRenderFinding,
  IAutoMovieRenderInventory,
  IAutoMovieRenderTarget,
  IAutoMovieSemanticMask,
  type IAutoMovieEvaluateRenderBudget,
  type IAutoMovieRenderReport,
} from "@automovie/interface";

import { AutoMovieEngineRenderMetrics } from "../../render/AutoMovieEngineRenderMetrics";
import { AutoMovieEngineRenderReportMaxContributors } from "../../render/AutoMovieEngineRenderReportMaxContributors";
import { digestRenderText } from "../render-id-encoding/digestRenderText";
import { evaluateRenderTargetBudget } from "./evaluateRenderTargetBudget";

export function evaluateRenderBudget(
  props: IAutoMovieEvaluateRenderBudget.IProps,
): IAutoMovieRenderReport {
  const {
    inventory,
    budget,
    mask,
    target,
  }: {
    inventory: IAutoMovieRenderInventory;
    budget: IAutoMovieRenderBudget | null;
    mask: IAutoMovieSemanticMask;
    target: IAutoMovieRenderTarget;
    maxContributors?: number;
  } = props;
  const limit: number =
    props.maxContributors ?? AutoMovieEngineRenderReportMaxContributors;
  if (limit < 1)
    throw new Error(
      `render report contributor bound must be at least 1, but was ${limit}`,
    );
  for (const [metric, value] of Object.entries(budget?.limits ?? {}))
    if (value < 0)
      throw new Error(
        `render budget limit for "${metric}" must be at or above zero, but was ${value}`,
      );

  const gaps: Map<AutoMovieRenderMetric, IAutoMovieRenderAnalysisGap> = new Map(
    inventory.gaps.map(
      (
        gap: IAutoMovieRenderAnalysisGap,
      ): [AutoMovieRenderMetric, IAutoMovieRenderAnalysisGap] => [
        gap.metric,
        gap,
      ],
    ),
  );
  const findings: IAutoMovieRenderFinding[] = AutoMovieEngineRenderMetrics.map(
    (
      metric:
        | "triangles"
        | "vertices"
        | "drawCalls"
        | "materials"
        | "textures"
        | "textureBytes"
        | "geometryBytes"
        | "lights"
        | "shadowMaps"
        | "nodes"
        | "instanceSets"
        | "instanceSlots"
        | "instanceChunks"
        | "fluidCells"
        | "fluidParticles",
    ): IAutoMovieRenderFinding =>
      evaluateRenderTargetBudget({ metric, inventory, budget, gap: gaps.get(metric), limit }),
  );
  const status: "within" | "over" | "incomplete" = findings.some(
    (finding: IAutoMovieRenderFinding): boolean => finding.status === "over",
  )
    ? "over"
    : findings.some(
          (finding: IAutoMovieRenderFinding): boolean =>
            finding.status === "unsupported" || finding.status === "not-run",
        )
      ? "incomplete"
      : "within";
  return {
    version: 1,
    protocol: "automovie.render-report.v1",
    tier: budget === null ? "unbudgeted" : budget.tier,
    status,
    findings,
    mask: mask.digest,
    target,
    digest: digestRenderText(
      JSON.stringify([
        "automovie.render-report.v1",
        budget === null ? "unbudgeted" : budget.tier,
        status,
        findings.map((finding: IAutoMovieRenderFinding): unknown[] => [
          finding.metric,
          finding.status,
          finding.measured,
          finding.limit,
          finding.excess,
          finding.contributors.map(
            (
              contributor: IAutoMovieRenderContributor,
            ): [string, string, number] => [
              contributor.owner,
              contributor.source,
              contributor.cost,
            ],
          ),
          finding.omittedContributors,
          finding.omittedCost,
          finding.recovery,
        ]),
        mask.digest,
        target.digest,
      ]),
    ),
  };
}
