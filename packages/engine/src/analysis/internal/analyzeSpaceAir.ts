import {
  IAutoMovieAnalysisMetric,
  IAutoMovieAnalysisMetricGap,
  IAutoMovieAnalysisRun,
  IAutoMovieAnalysisWarning,
  type IAutoMovieAnalyzeSpaceAir,
  type IAutoMovieSpaceAirRequest,
} from "@automovie/interface";

import { analysisMetric } from "./analysisMetric";
import { analysisSettingsTargets } from "./analysisSettingsTargets";
import { assertAnalysisTargets } from "./assertAnalysisTargets";
import { sealAnalysisRun } from "./sealAnalysisRun";
import { warnAnalysisTargetKeys } from "./warnAnalysisTargetKeys";

/*
 * Solve one space for ventilation, and refuse to pretend it solved the air.
 *
 * What a well-mixed zone model can answer, it answers exactly: the air change
 * rate `n = 3600 * Q / V`, the outdoor air per person `1000 * Q / N`, and the
 * steady-state contaminant balance `C = Co + 1e6 * N * G / Q`. Those are
 * closed-form and are checked against hand arithmetic.
 *
 * What it cannot answer, it refuses to. Air stagnation and a velocity field are
 * properties of a flow solution, and no amount of zone arithmetic produces one,
 * so both are `unsupported` metrics naming exactly what is missing. This is the
 * whole point of the contract: the honest answer to "where does the air sit
 * still" is that this host does not know, and a number invented here would be
 * indistinguishable from one that was computed.
 *
 * A zero supply flow leaves the steady-state concentration a gap whose reason
 * depends on the generation `N * G`: with occupants generating carbon dioxide
 * it rises without bound, and with none it stays wherever it starts, so no
 * steady state is unique either way.
 *
 * Throws on a malformed request (see IAutoMovieSpaceAirRequest). The
 * returned run is always `solved` and carries no spatial samples.
 *
 * Each rate divides first when its product would pass binary64, so a ratio in
 * range is not lost to an intermediate infinity. A rate or concentration that
 * is itself past that range reads as an infinity.
 */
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

/*
 * `factor * numerator / denominator`, multiplied first.
 *
 * A finite product past binary64 would read as an infinity although the
 * quotient can be in range, so the division goes first in that case. Ordinary
 * products keep the multiply-first rounding.
 */
function scaledQuotient(
  factor: number,
  numerator: number,
  denominator: number,
): number {
  const product: number = factor * numerator;
  return Math.abs(product) !== Infinity
    ? product / denominator
    : factor * (numerator / denominator);
}

/*
 * Check nonblank header strings, positive volume, null/nonnegative flow,
 * whole nonnegative occupancy and nonnegative carbon-dioxide inputs before
 * target admission. Throws at the first defect; nested typed-record shape is a
 * premise and derived arithmetic is not certified.
 *
 * One fixed field pass plus the shared target scan uses target-proportional
 * temporary ids and retains no request or verdict after return or throw.
 */
function validateAirRequest(request: IAutoMovieSpaceAirRequest): void {
  for (const [label, value] of [
    ["subject", request.subject],
    ["input revision", request.inputRevision],
  ] as const)
    if (value.trim().length === 0)
      throw new Error(`a ventilation study must state a non-blank ${label}`);
  if (request.volume <= 0)
    throw new Error(
      `a ventilated space volume must be above zero, but was ${request.volume}`,
    );
  if (request.supplyFlow !== null && request.supplyFlow < 0)
    throw new Error(
      `a supply flow must be null or at or above zero, but was ${request.supplyFlow}`,
    );
  const occupants: number = request.occupants;
  if (occupants < 0 || Math.floor(occupants) !== occupants)
    throw new Error(
      `an occupancy must be a whole number at or above zero, but was ${occupants}`,
    );
  for (const key of ["occupantCarbonDioxide", "outdoorCarbonDioxide"] as const)
    if (request[key] < 0)
      throw new Error(
        `${key} must be at or above zero, but was ${request[key]}`,
      );
  assertAnalysisTargets(request.targets);
}
