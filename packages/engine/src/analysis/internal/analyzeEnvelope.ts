import {
  IAutoMovieAnalysisMetric,
  IAutoMovieAnalysisMetricGap,
  IAutoMovieAnalysisSample,
  IAutoMovieAnalysisSolver,
  IAutoMovieAnalysisWarning,
  type IAutoMovieAnalyzeEnvelope,
  type IAutoMovieEnvelopeAssembly,
  type IAutoMovieEnvelopeBridge,
  type IAutoMovieEnvelopeLayer,
  type IAutoMovieEnvelopeRequest,
  IAutoMovieEnvironmentInstant,
} from "@automovie/interface";

import { analysisMetric } from "./analysisMetric";
import { analysisSettingsTargets } from "./analysisSettingsTargets";
import { calculateDewPoint } from "./calculateDewPoint";
import { resolveEnvelopeRequest } from "./resolveEnvelopeRequest";
import { sealAnalysisRun } from "./sealAnalysisRun";
import { warnAnalysisTargetKeys } from "./warnAnalysisTargetKeys";

/*
 * Solve one envelope for heat and for surface condensation, as two runs.
 *
 * Two runs rather than one because heat and moisture are two domains a report
 * rolls up separately: a wall may be warm enough and still wet, and one merged
 * verdict would let either fact hide the other. Both read the same inputs and
 * carry the same settings digest, so they are provably about the same
 * envelope.
 *
 * The governing model is the one-dimensional steady-state network, stated
 * exactly:
 *
 * - `R = Rsi + sum(t / lambda) + Rse`, and `U = 1 / R`;
 * - The interior surface sits at `Tsi = Ti - U * Rsi * (Ti - Te)`, so the
 *   temperature factor `fRsi = (Tsi - Te) / (Ti - Te)` reduces exactly to `1 -
 *   U*Rsi` and needs no temperatures at all;
 * - Fabric loss is `sum(U * A) * dT` and linear bridges add `sum(psi * L) * dT`;
 * - The dew point comes from `calculateDewPoint`, the Magnus form, and surface
 *   condensation is `Tsi <= Td`.
 *
 * What it does not do, it says. Condensation inside the build-up, which needs
 * vapour diffusion, and solar gain through glazing each appear as an
 * `unsupported` metric with the exact reason, because an envelope study that
 * quietly omitted them would read as a complete answer. Transient storage is
 * excluded by the steady-state model itself, which the solver's model text
 * states.
 *
 * Without an exterior boundary condition there is no answer at all, and both
 * runs come back `not-run` naming the missing input rather than assuming a
 * temperature nobody declared.
 *
 * The Magnus coefficients are fitted over roughly -45 to 60 degC, and an indoor
 * temperature outside that range is not refused. Throws on malformed requests.
 * Area-weighted means and the bridge share recover from their own sums or
 * products passing binary64; a resistance, loss or temperature past that range
 * reads as an infinity, and the Magnus form keeps its singularities.
 */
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
    metric(request, thermalWarnings, {
      key: "envelope.thermalTransmittance.areaWeighted",
      unit: "W/(m2*K)",
      value: areaMean(
        solved,
        (entry: ISolvedAssembly): number => entry.transmittance,
      ),
    }),
    metric(request, thermalWarnings, {
      key: "envelope.thermalTransmittance.max",
      unit: "W/(m2*K)",
      value: Math.max(
        ...solved.map((entry: ISolvedAssembly): number => entry.transmittance),
      ),
    }),
    metric(request, thermalWarnings, {
      key: "envelope.heatLoss",
      unit: "W",
      value: heatLoss,
    }),
    metric(request, thermalWarnings, {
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
    metric(request, thermalWarnings, {
      key: "envelope.temperatureFactor.min",
      unit: "ratio",
      value: Math.min(
        ...solved.map(
          (entry: ISolvedAssembly): number => entry.temperatureFactor,
        ),
      ),
    }),
    metric(request, thermalWarnings, {
      key: "envelope.surfaceTemperature",
      unit: "degC",
      value: areaMean(
        solved,
        (entry: ISolvedAssembly): number => entry.surface,
      ),
    }),
    metric(request, thermalWarnings, {
      key: "envelope.surfaceTemperature.min",
      unit: "degC",
      value: Math.min(
        ...solved.map((entry: ISolvedAssembly): number => entry.surface),
      ),
    }),
    metric(request, thermalWarnings, {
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
    humidity === 0 ? null : calculateDewPoint(indoor, humidity);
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
    metric(request, moistureWarnings, {
      key: "space.dewPoint",
      unit: "degC",
      value: dewPoint,
      gap: dewPoint === null ? noDewPoint : undefined,
    }),
    metric(request, moistureWarnings, {
      key: "envelope.condensationMargin",
      unit: "K",
      value:
        margins === null
          ? null
          : areaMean(margins, (entry: IAssemblyMargin): number => entry.margin),
      gap: margins === null ? noDewPoint : undefined,
    }),
    metric(request, moistureWarnings, {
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
    metric(request, moistureWarnings, {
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
    metric(request, moistureWarnings, {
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

/*
 * One assembly solved for transmittance and interior surface temperature.
 */
interface ISolvedAssembly {
  /*
   * Borrowed assembly whose layers and films were used.
   */
  assembly: IAutoMovieEnvelopeAssembly;

  /*
   * Reciprocal series resistance in W/(m2*K).
   */
  transmittance: number;

  /*
   * Dimensionless 1-U*Rsi factor, independent of air-temperature difference.
   */
  temperatureFactor: number;

  /*
   * Interior face temperature in degrees Celsius.
   */
  surface: number;
}

/*
 * One assembly's interior surface margin over the indoor dew point.
 */
interface IAssemblyMargin {
  /*
   * Borrowed assembly receiving the margin sample.
   */
  assembly: IAutoMovieEnvelopeAssembly;

  /*
   * Interior face temperature minus indoor dew point, in kelvins.
   */
  margin: number;
}

/*
 * Area-weighted mean of one value per assembly, in that value's unit.
 *
 * The quotient of summed products and summed areas is returned whenever
 * neither sum overflowed. Finite areas or products can sum past binary64
 * although the mean lies between the extreme values, and the quotient would
 * then read 0 or NaN. In that case the areas are divided by the largest one
 * and normalized into convex weights first. An infinite value keeps the mean
 * infinite either way.
 *
 * At most three O(N) folds use constant extra storage and retain nothing.
 */
function areaMean<Entry extends { assembly: IAutoMovieEnvelopeAssembly }>(
  entries: readonly Entry[],
  value: (entry: Entry) => number,
): number {
  let weighted: number = 0;
  let area: number = 0;
  for (const entry of entries) {
    weighted += value(entry) * entry.assembly.area;
    area += entry.assembly.area;
  }
  if (Math.abs(weighted) !== Infinity && area !== Infinity)
    return weighted / area;
  const largest: number = Math.max(
    ...entries.map((entry: Entry): number => entry.assembly.area),
  );
  const total: number = entries.reduce(
    (sum: number, entry: Entry): number => sum + entry.assembly.area / largest,
    0,
  );
  return entries.reduce(
    (sum: number, entry: Entry): number =>
      sum + value(entry) * (entry.assembly.area / largest / total),
    0,
  );
}

/*
 * Share of the nonzero envelope heat loss carried by thermal bridges.
 *
 * Both losses carry the same air-temperature difference, which can carry a
 * finite product past binary64 and leave the quotient as an infinity over an
 * infinity. In that case the share is read from the two conductances alone,
 * each divided by the larger magnitude so that their sum stays in range. A
 * conductance sum that itself passed binary64 is already an infinity and is not
 * recovered here.
 */
function bridgeShare(fabric: number, bridge: number, delta: number): number {
  const heatLoss: number = (fabric + bridge) * delta;
  const bridgeLoss: number = bridge * delta;
  if (Math.abs(heatLoss) !== Infinity && Math.abs(bridgeLoss) !== Infinity)
    return bridgeLoss / heatLoss;
  const larger: number = Math.max(Math.abs(fabric), Math.abs(bridge));
  return bridge / larger / (fabric / larger + bridge / larger);
}

/*
 * Forward one computed envelope metric to the shared target/gap builder with
 * this run's warning sink. Null values require a gap; same-unit target
 * matching remains with that owner rather than a second envelope policy.
 *
 * Target lookup costs O(T); the new metric and any warning belong to the run,
 * while this adapter retains no request or result between calls.
 */
function metric(
  request: IAutoMovieEnvelopeRequest,
  warnings: IAutoMovieAnalysisWarning[],
  props: IMetricProps,
): IAutoMovieAnalysisMetric {
  return analysisMetric({
    key: props.key,
    unit: props.unit,
    value: props.value,
    targets: request.targets,
    warnings,
    gap: props.gap,
    status: props.status,
  });
}

/*
 * Serialize both runs' common instant, indoor conditions, ordered
 * assembly/layer/bridge fields and projected targets. The context id and
 * resolved instant identify the read boundary condition; nested
 * instant/position records are serialized as supplied and may carry extra
 * runtime fields.
 *
 * Linear entry and encoded-text work builds temporary projections and a
 * returned string reused by both seals; it caches nothing beyond this study.
 */
function envelopeSettings(
  request: IAutoMovieEnvelopeRequest,
  instant: IAutoMovieEnvironmentInstant | null,
): string {
  return JSON.stringify({
    context: request.context.id,
    instant,
    indoor: {
      airTemperature: request.indoor.airTemperature,
      relativeHumidity: request.indoor.relativeHumidity,
    },
    assemblies: request.assemblies.map(
      (assembly: IAutoMovieEnvelopeAssembly): IAutoMovieEnvelopeAssembly => ({
        id: assembly.id,
        boundary: assembly.boundary,
        layers: assembly.layers.map(
          (layer: IAutoMovieEnvelopeLayer): IAutoMovieEnvelopeLayer => ({
            id: layer.id,
            thickness: layer.thickness,
            conductivity: layer.conductivity,
          }),
        ),
        interiorFilm: assembly.interiorFilm,
        exteriorFilm: assembly.exteriorFilm,
        area: assembly.area,
        position: assembly.position,
      }),
    ),
    bridges: request.bridges.map(
      (bridge: IAutoMovieEnvelopeBridge): IAutoMovieEnvelopeBridge => ({
        id: bridge.id,
        assembly: bridge.assembly,
        linearTransmittance: bridge.linearTransmittance,
        length: bridge.length,
      }),
    ),
    targets: analysisSettingsTargets(request.targets),
  });
}

interface IAnalyzeEnvelopeMissing {
  reason: string;
  remedy: string;
}

interface IMetricProps {
  key: string;
  unit: string;
  value: number | null;
  gap?: IAutoMovieAnalysisMetricGap;
  status?: "unsupported" | "not-run";
}
