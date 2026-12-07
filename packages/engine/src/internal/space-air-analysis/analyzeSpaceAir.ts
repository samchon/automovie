import {
  IAutoMovieAnalysisMetric,
  IAutoMovieAnalysisMetricGap,
  IAutoMovieAnalysisRun,
  IAutoMovieAnalysisWarning,
  type IAutoMovieAnalyzeSpaceAir,
  type IAutoMovieSpaceAirRequest,
} from "@automovie/interface";

import { analysisMetric } from "../analysis-run/analysisMetric";
import { analysisSettingsTargets } from "../analysis-run/analysisSettingsTargets";
import { sealAnalysisRun } from "../analysis-run/sealAnalysisRun";
import { warnAnalysisTargetKeys } from "../analysis-run/warnAnalysisTargetKeys";
import { scaledQuotient } from "./scaledQuotient";
import { validateAirRequest } from "./validateAirRequest";

export function analyzeSpaceAir(
  props: IAutoMovieAnalyzeSpaceAir.IProps,
): IAutoMovieAnalysisRun {
  const request: IAutoMovieSpaceAirRequest = props.request;
  validateAirRequest(request);
  const warnings: IAutoMovieAnalysisWarning[] = [];
  const flow: number | null = request.supplyFlow;
  const generation: number = request.occupants * request.occupantCarbonDioxide;
  const noFlow: IAutoMovieAnalysisMetricGap = {
    reason:
      "the space declares no mechanical outdoor-air supply, so no ventilation rate exists to report",
    remedy:
      "declare the supply flow the space is ventilated at, or record an infiltration study as its own run",
  };
  function air(
    key: string,
    unit: string,
    value: number | null,
    gap?: IAutoMovieAnalysisMetricGap,
    status?: "unsupported" | "not-run",
  ): IAutoMovieAnalysisMetric {
    return analysisMetric({
      key,
      unit,
      value,
      targets: request.targets,
      warnings,
      gap,
      status,
    });
  }
  const metrics: IAutoMovieAnalysisMetric[] = [
    air(
      "space.airChangeRate",
      "1/h",
      flow === null ? null : scaledQuotient(flow, 3600, request.volume),
      flow === null ? noFlow : undefined,
    ),
    air(
      "space.freshAirPerOccupant",
      "L/(s*person)",
      flow === null || request.occupants === 0
        ? null
        : scaledQuotient(flow, 1000, request.occupants),
      flow === null
        ? noFlow
        : request.occupants === 0
          ? {
              reason:
                "the space declares no occupants, so outdoor air per person is undefined",
              remedy:
                "declare the occupancy the ventilation is designed for, or judge the space by its air change rate",
            }
          : undefined,
    ),
    air(
      "space.carbonDioxide.steadyState",
      "ppm",
      flow === null || flow === 0
        ? null
        : request.outdoorCarbonDioxide +
            scaledQuotient(
              1e6 * request.occupants,
              request.occupantCarbonDioxide,
              flow,
            ),
      flow === null
        ? noFlow
        : flow === 0
          ? generation === 0
            ? {
                reason:
                  "the space declares a supply flow of 0 m3/s and generates no carbon dioxide, so its concentration stays wherever it starts and has no unique steady state",
                remedy:
                  "declare the outdoor-air flow the space is actually ventilated at",
              }
            : {
                reason:
                  "the space declares a supply flow of 0 m3/s while its occupants generate carbon dioxide, so the concentration rises without bound and reaches no steady state",
                remedy:
                  "declare the outdoor-air flow the space is actually ventilated at",
              }
          : undefined,
    ),
    air(
      "space.airVelocity.mean",
      "m/s",
      null,
      {
        reason:
          "this host solves a well-mixed zone balance and computes no flow field, so air speed inside the space is not known",
        remedy:
          "bind a computational fluid dynamics adapter and record its result as its own run",
      },
      "unsupported",
    ),
    air(
      "space.stagnationVolumeFraction",
      "ratio",
      null,
      {
        reason:
          "stagnation is a property of a velocity field, and this host computes none; a zone air change rate cannot locate still air",
        remedy:
          "bind a computational fluid dynamics adapter and record its result as its own run",
      },
      "unsupported",
    ),
  ];
  warnAnalysisTargetKeys({
    targets: request.targets,
    keys: metrics.map((entry: IAutoMovieAnalysisMetric): string => entry.key),
    warnings,
  });
  return sealAnalysisRun({
    id: request.id,
    domain: "air",
    subject: request.subject,
    inputRevision: request.inputRevision,
    solver: {
      id: "automovie.air.well-mixed-zone",
      version: "1",
      model:
        "well-mixed single-zone balance n=3600Q/V, per-person 1000Q/N, steady-state C=Co+1e6*N*G/Q; no flow field, so stagnation and air speed are unsupported",
    },
    settings: JSON.stringify({
      volume: request.volume,
      supplyFlow: request.supplyFlow,
      occupants: request.occupants,
      occupantCarbonDioxide: request.occupantCarbonDioxide,
      outdoorCarbonDioxide: request.outdoorCarbonDioxide,
      targets: analysisSettingsTargets(request.targets),
    }),
    outcome: { success: true, metrics, samples: [], warnings },
  });
}
