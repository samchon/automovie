import {
  IAutoMovieAnalysisMetric,
  IAutoMovieAnalysisMetricGap,
  IAutoMovieAnalysisSample,
  IAutoMovieAnalysisSolver,
  IAutoMovieAnalysisWarning,
  IAutoMovieEnvironmentInstant,
  type IAutoMovieAnalyzeEnvelope,
  type IAutoMovieEnvelopeAssembly,
  type IAutoMovieEnvelopeBridge,
  type IAutoMovieEnvelopeLayer,
  type IAutoMovieEnvelopeRequest,
} from "@automovie/interface";

import { sealAnalysisRun } from "../analysis-run/sealAnalysisRun";
import { warnAnalysisTargetKeys } from "../analysis-run/warnAnalysisTargetKeys";
import { magnusDewPoint } from "../psychrometrics/magnusDewPoint";
import type { IAnalyzeEnvelopeMissing } from "./IAnalyzeEnvelopeMissing";
import type { IAssemblyMargin } from "./IAssemblyMargin";
import type { ISolvedAssembly } from "./ISolvedAssembly";
import { areaMean } from "./areaMean";
import { bridgeShare } from "./bridgeShare";
import { envelopeMetric } from "./envelopeMetric";
import { envelopeSettings } from "./envelopeSettings";
import { resolveEnvelopeRequest } from "./resolveEnvelopeRequest";

export function analyzeEnvelope(
  props: IAutoMovieAnalyzeEnvelope.IProps,
): IAutoMovieAnalyzeEnvelope.IResult {
  const request: IAutoMovieEnvelopeRequest = props.request;
  const instant: IAutoMovieEnvironmentInstant | null =
    resolveEnvelopeRequest(request);
  const settings: string = envelopeSettings(request, instant);
  const solver: IAutoMovieAnalysisSolver = {
    id: "automovie.envelope.steady-state-1d",
    version: "1",
    model:
      "1D steady-state resistance network U=1/(Rsi+sum(t/lambda)+Rse), surface Tsi=Ti-U*Rsi*(Ti-Te), Magnus dew point; transient storage, vapour diffusion and solar gain excluded",
  };
  const exterior: number | null =
    instant === null ? null : instant.outdoorAirTemperature;
  if (exterior === null) {
    const missing: IAnalyzeEnvelopeMissing =
      instant === null
        ? {
            reason:
              "the study names no environmental instant, so no exterior air temperature was supplied",
            remedy:
              "name an instant of the environment context that declares an outdoor air temperature",
          }
        : {
            reason: `instant "${instant.id}" declares no outdoor air temperature, so the exterior boundary condition is missing`,
            remedy: `declare outdoorAirTemperature on instant "${instant.id}", or name an instant that does`,
          };
    return {
      thermal: sealAnalysisRun({
        id: `${request.id}.thermal`,
        domain: "thermal",
        subject: request.subject,
        inputRevision: request.inputRevision,
        solver,
        settings,
        outcome: { success: false, type: "not-run", ...missing },
      }),
      moisture: sealAnalysisRun({
        id: `${request.id}.moisture`,
        domain: "moisture",
        subject: request.subject,
        inputRevision: request.inputRevision,
        solver,
        settings,
        outcome: { success: false, type: "not-run", ...missing },
      }),
    };
  }

  const indoor: number = request.indoor.airTemperature;
  const delta: number = indoor - exterior;
  // One shared observation about the inputs, then a separate sink per run: a
  // target stated in the wrong unit for a moisture metric is a fact about the
  // moisture run, and carrying it on the thermal run would tell a reader the
  // heat result had a problem it does not have.
  const shared: IAutoMovieAnalysisWarning[] = [];
  if (delta <= 0)
    shared.push({
      code: "reverse-heat-flow",
      // `Tsi = Ti - U*Rsi*(Ti - Te)` and `U*Rsi < 1`, so the interior face sits
      // between the two air temperatures: it is never colder than the indoor
      // air once the outdoor air is at or above it. Saying it is the *warm*
      // side would be a claim the equal-temperature case contradicts, and this
      // warning exists to keep a reader from misreading the margin.
      detail: `indoor air at ${indoor} degC is not warmer than outdoor air at ${exterior} degC, so the interior surface is no colder than the indoor air; the surface condensation criterion is reported but is not the governing risk`,
      subject: null,
    });
  const thermalWarnings: IAutoMovieAnalysisWarning[] = [...shared];
  const moistureWarnings: IAutoMovieAnalysisWarning[] = [...shared];

  const solved: ISolvedAssembly[] = request.assemblies.map(
    (assembly: IAutoMovieEnvelopeAssembly): ISolvedAssembly => {
      const resistance: number =
        assembly.interiorFilm +
        assembly.layers.reduce(
          (sum: number, layer: IAutoMovieEnvelopeLayer): number =>
            sum + layer.thickness / layer.conductivity,
          0,
        ) +
        assembly.exteriorFilm;
      const transmittance: number = 1 / resistance;
      return {
        assembly,
        transmittance,
        temperatureFactor: 1 - transmittance * assembly.interiorFilm,
        surface: indoor - transmittance * assembly.interiorFilm * delta,
      };
    },
  );
  const fabric: number = solved.reduce(
    (sum: number, entry: ISolvedAssembly): number =>
      sum + entry.transmittance * entry.assembly.area,
    0,
  );
  const bridge: number = request.bridges.reduce(
    (sum: number, entry: IAutoMovieEnvelopeBridge): number =>
      sum + entry.linearTransmittance * entry.length,
    0,
  );
  const heatLoss: number = (fabric + bridge) * delta;

  const thermalMetrics: IAutoMovieAnalysisMetric[] = [
    envelopeMetric(request, thermalWarnings, {
      key: "envelope.thermalTransmittance.areaWeighted",
      unit: "W/(m2*K)",
      value: areaMean(
        solved,
        (entry: ISolvedAssembly): number => entry.transmittance,
      ),
    }),
    envelopeMetric(request, thermalWarnings, {
      key: "envelope.thermalTransmittance.max",
      unit: "W/(m2*K)",
      value: Math.max(
        ...solved.map((entry: ISolvedAssembly): number => entry.transmittance),
      ),
    }),
    envelopeMetric(request, thermalWarnings, {
      key: "envelope.heatLoss",
      unit: "W",
      value: heatLoss,
    }),
    envelopeMetric(request, thermalWarnings, {
      key: "envelope.thermalBridgeShare",
      unit: "ratio",
      value: heatLoss === 0 ? null : bridgeShare(fabric, bridge, delta),
      gap:
        heatLoss === 0
          ? {
              // Stated as the measured fact rather than as its usual cause. The
              // usual cause is equal air temperatures, but the share is
              // undefined whenever the loss is zero, and a reason that named
              // only the temperatures would be a sentence the artifact itself
              // could contradict.
              reason: `the envelope carries no heat flow at all with indoor air at ${indoor} degC against outdoor air at ${exterior} degC, so there is nothing to apportion between fabric and bridges`,
              remedy:
                "analyse an instant whose outdoor air temperature differs from the indoor air temperature",
            }
          : undefined,
    }),
    envelopeMetric(request, thermalWarnings, {
      key: "envelope.temperatureFactor.min",
      unit: "ratio",
      value: Math.min(
        ...solved.map(
          (entry: ISolvedAssembly): number => entry.temperatureFactor,
        ),
      ),
    }),
    envelopeMetric(request, thermalWarnings, {
      key: "envelope.surfaceTemperature",
      unit: "degC",
      value: areaMean(
        solved,
        (entry: ISolvedAssembly): number => entry.surface,
      ),
    }),
    envelopeMetric(request, thermalWarnings, {
      key: "envelope.surfaceTemperature.min",
      unit: "degC",
      value: Math.min(
        ...solved.map((entry: ISolvedAssembly): number => entry.surface),
      ),
    }),
    envelopeMetric(request, thermalWarnings, {
      key: "envelope.solarHeatGain",
      unit: "W",
      value: null,
      gap: {
        reason:
          "this solver reads no glazing g-value and no solar incidence, so heat gained through the envelope by sunlight is not computed",
        remedy:
          "bind a solar-gain adapter and record its result as its own run, or read this envelope as a conduction-only study",
      },
      status: "unsupported",
    }),
  ];
  const thermalSamples: IAutoMovieAnalysisSample[] = solved.map(
    (entry: ISolvedAssembly): IAutoMovieAnalysisSample => ({
      id: entry.assembly.id,
      key: "envelope.surfaceTemperature",
      position: entry.assembly.position,
      value: entry.surface,
    }),
  );

  const humidity: number = request.indoor.relativeHumidity;
  const dewPoint: number | null =
    humidity === 0 ? null : magnusDewPoint(indoor, humidity);
  const noDewPoint: IAutoMovieAnalysisMetricGap = {
    reason:
      "the indoor air declares 0 relative humidity, which has no dew point at any temperature",
    remedy:
      "declare the indoor relative humidity the space is actually conditioned to",
  };
  const margins: IAssemblyMargin[] | null =
    dewPoint === null
      ? null
      : solved.map(
          (entry: ISolvedAssembly): IAssemblyMargin => ({
            assembly: entry.assembly,
            margin: entry.surface - dewPoint,
          }),
        );
  const moistureMetrics: IAutoMovieAnalysisMetric[] = [
    envelopeMetric(request, moistureWarnings, {
      key: "space.dewPoint",
      unit: "degC",
      value: dewPoint,
      gap: dewPoint === null ? noDewPoint : undefined,
    }),
    envelopeMetric(request, moistureWarnings, {
      key: "envelope.condensationMargin",
      unit: "K",
      value:
        margins === null
          ? null
          : areaMean(margins, (entry: IAssemblyMargin): number => entry.margin),
      gap: margins === null ? noDewPoint : undefined,
    }),
    envelopeMetric(request, moistureWarnings, {
      key: "envelope.condensationMargin.min",
      unit: "K",
      value:
        margins === null
          ? null
          : Math.min(
              ...margins.map((entry: IAssemblyMargin): number => entry.margin),
            ),
      gap: margins === null ? noDewPoint : undefined,
    }),
    envelopeMetric(request, moistureWarnings, {
      key: "envelope.condensationRisk",
      unit: "count",
      value:
        margins === null
          ? null
          : margins.filter(
              (entry: IAssemblyMargin): boolean => entry.margin <= 0,
            ).length,
      gap: margins === null ? noDewPoint : undefined,
    }),
    envelopeMetric(request, moistureWarnings, {
      key: "envelope.interstitialCondensation",
      unit: "count",
      value: null,
      gap: {
        reason:
          "this solver reads no vapour resistivity, so condensation inside the build-up is not computed; only the interior surface is judged",
        remedy:
          "bind a vapour-diffusion adapter and record its result as its own run",
      },
      status: "unsupported",
    }),
  ];
  const moistureSamples: IAutoMovieAnalysisSample[] =
    margins === null
      ? []
      : margins.map(
          (entry: IAssemblyMargin): IAutoMovieAnalysisSample => ({
            id: entry.assembly.id,
            key: "envelope.condensationMargin",
            position: entry.assembly.position,
            value: entry.margin,
          }),
        );

  // Checked against both runs at once. Heat and moisture are two domains of one
  // study, so a dew-point target is not "unmatched" merely because the thermal
  // run has no such metric, and the observation belongs to whichever run a
  // reader happens to open.
  const unknown: IAutoMovieAnalysisWarning[] = [];
  warnAnalysisTargetKeys({
    targets: request.targets,
    keys: [...thermalMetrics, ...moistureMetrics].map(
      (entry: IAutoMovieAnalysisMetric): string => entry.key,
    ),
    warnings: unknown,
  });
  thermalWarnings.push(...unknown);
  moistureWarnings.push(...unknown);

  return {
    thermal: sealAnalysisRun({
      id: `${request.id}.thermal`,
      domain: "thermal",
      subject: request.subject,
      inputRevision: request.inputRevision,
      solver,
      settings,
      outcome: {
        success: true,
        metrics: thermalMetrics,
        samples: thermalSamples,
        warnings: thermalWarnings,
      },
    }),
    moisture: sealAnalysisRun({
      id: `${request.id}.moisture`,
      domain: "moisture",
      subject: request.subject,
      inputRevision: request.inputRevision,
      solver,
      settings,
      outcome: {
        success: true,
        metrics: moistureMetrics,
        samples: moistureSamples,
        warnings: moistureWarnings,
      },
    }),
  };
}
