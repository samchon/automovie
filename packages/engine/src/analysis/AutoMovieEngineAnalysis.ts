import {
  AutoMovieAnalysisDomain,
  IAutoMovieAnalysisDomainRollup,
  IAutoMovieAnalysisGap,
  IAutoMovieAnalysisMetric,
  IAutoMovieAnalysisMetricGap,
  IAutoMovieAnalysisOutcome,
  IAutoMovieAnalysisReport,
  IAutoMovieAnalysisRun,
  IAutoMovieAnalysisSample,
  IAutoMovieAnalysisSolver,
  IAutoMovieAnalysisTarget,
  IAutoMovieAnalysisWarning,
  IAutoMovieConstraintViolation,
  IAutoMovieEnvironmentInstant,
  IAutoMovieHalfSpacePlane,
  IAutoMovieValidation,
  IAutoMovieVector3,
  type AutoMovieAnalysisComparison,
  type IAutoMovieAcousticPartition,
  type IAutoMovieAcousticReceiver,
  type IAutoMovieAcousticRequest,
  type IAutoMovieAcousticSource,
  type IAutoMovieAcousticSurface,
  type IAutoMovieAnalysisMetricInput,
  type IAutoMovieAnalysisSolid,
  type IAutoMovieAnalysisWorkplane,
  type IAutoMovieAnalyzeAcoustics,
  type IAutoMovieAnalyzeDaylight,
  type IAutoMovieAnalyzeEnvelope,
  type IAutoMovieAnalyzeSpaceAir,
  type IAutoMovieDaylightRequest,
  type IAutoMovieEnvelopeAssembly,
  type IAutoMovieEnvelopeBridge,
  type IAutoMovieEnvelopeLayer,
  type IAutoMovieEnvelopeRequest,
  type IAutoMovieResolveDaylightRequest,
  type IAutoMovieSealAnalysisRun,
  type IAutoMovieSkyIlluminance,
  type IAutoMovieSpaceAirRequest,
  type IAutoMovieSummarizeAnalysis,
  type IAutoMovieValidateAnalysisRun,
  type IAutoMovieViolationAppendRangeTextSink,
  type IAutoMovieViolationAppendSink,
  type IAutoMovieViolationAppendTextSink,
  type IAutoMovieViolationCollector,
  type IAutoMovieWarnAnalysisTargetKeys,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineRenderTarget } from "../render/AutoMovieEngineRenderTarget";
import { AutoMovieEngineText } from "../text/AutoMovieEngineText";
import { AutoMovieEngineSha256DigestPattern } from "../validation/AutoMovieEngineSha256DigestPattern";
import { AutoMovieEngineViolationCollector } from "../validation/AutoMovieEngineViolationCollector";
import { AutoMovieEngineAnalysisDomains } from "./AutoMovieEngineAnalysisDomains";
import { AutoMovieEngineAnalysisMaxSamples } from "./AutoMovieEngineAnalysisMaxSamples";
import { AutoMovieEngineAnalysisMinSolidPlanes } from "./AutoMovieEngineAnalysisMinSolidPlanes";
import { AutoMovieEngineAnalysisReportMaxGaps } from "./AutoMovieEngineAnalysisReportMaxGaps";
import { AutoMovieEngineDaylightSkyModel } from "./AutoMovieEngineDaylightSkyModel";
import { AutoMovieEngineEnvironment } from "./AutoMovieEngineEnvironment";
import { AutoMovieEngineSabineConstant } from "./AutoMovieEngineSabineConstant";
import { artificialIlluminance } from "../internal/lighting-analysis/artificialIlluminance";
import { daylightSettings } from "../internal/lighting-analysis/daylightSettings";

/**
 * Deterministic analyses for declared acoustic, daylight, envelope and air
 * studies.
 */
export namespace AutoMovieEngineAnalysis {
  /**
   * Build a finite measured metric or record a measurement gap.
   *
   * Null requires a reason and remedy and defaults to not-run. A measured value
   * requires a number and an absent gap. Pass admitted targets. The first
   * matching key with the same unit determines the verdict. A unit mismatch
   * appends a warning and yields an untargeted metric.
   */
  export function analysisMetric(
    props: IAutoMovieAnalysisMetricInput.IProps,
  ): IAutoMovieAnalysisMetric {
    const key: string = props.key;
    const unit: string = props.unit;
    const value: number | null = props.value;
    const gap: IAutoMovieAnalysisMetricGap | undefined = props.gap;
    if (value === null) {
      if (gap === undefined)
        throw new Error(
          `analysis metric "${key}" produced no value and must state why`,
        );
      return {
        key,
        unit,
        value: null,
        target: null,
        comparison: null,
        status: props.status ?? "not-run",
        gap,
      };
    }
    if (gap !== undefined)
      throw new Error(
        `analysis metric "${key}" carries both a value and a gap; a measured metric has no gap`,
      );
    const target: IAutoMovieAnalysisTarget | undefined = props.targets.find(
      (entry: IAutoMovieAnalysisTarget): boolean => entry.key === key,
    );
    if (target === undefined)
      return {
        key,
        unit,
        value,
        target: null,
        comparison: null,
        status: "untargeted",
        gap: null,
      };
    if (target.unit !== unit) {
      props.warnings.push({
        code: "target-unit-mismatch",
        detail: `target for "${key}" is declared in ${target.unit} while the metric is measured in ${unit}; the target was ignored`,
        subject: key,
      });
      return {
        key,
        unit,
        value,
        target: null,
        comparison: null,
        status: "untargeted",
        gap: null,
      };
    }
    return {
      key,
      unit,
      value,
      target: target.value,
      comparison: target.comparison,
      status: analysisTargetMet(value, target.value, target.comparison)
        ? "meets"
        : "misses",
      gap: null,
    };
  }

  /**
   * Solve a room's broadband reverberation, receiver levels and partition
   * transmission.
   *
   * The Sabine time is 0.161 times the room volume divided by the sum of
   * surface area times absorption. At each receiver, direct and diffuse energy
   * add before conversion to decibels. Partition transmission uses
   * area-weighted power, so a weaker panel can dominate the result.
   *
   * A room with zero or complete absorption cannot supply a diffuse-field
   * measurement. The level metrics and receiver samples are unavailable when
   * any receiver's energy underflows or overflows. Speech transmission index is
   * unsupported. A run with available levels has one sample per receiver.
   *
   * Malformed requests throw. A receiver at most 1e-12 metres from any source
   * also throws.
   */
  export function acoustics(
    props: IAutoMovieAnalyzeAcoustics.IProps,
  ): IAutoMovieAnalysisRun {
    const request: IAutoMovieAcousticRequest = props.request;
    validateAcousticRequest(request);
    const powers: number[] = request.sources.map(
      (source: IAutoMovieAcousticSource): number =>
        Math.pow(10, source.soundPower / 10),
    );
    // Computed for every receiver even when no level will be reported, because
    // the same pass refuses a receiver standing on a source.
    const direct: number[] = request.receivers.map(
      (receiver: IAutoMovieAcousticReceiver): number =>
        directField(request.sources, powers, receiver),
    );
    const warnings: IAutoMovieAnalysisWarning[] = [];
    const area: number = request.surfaces.reduce(
      (sum: number, surface: IAutoMovieAcousticSurface): number =>
        sum + surface.area,
      0,
    );
    const absorption: number = request.surfaces.reduce(
      (sum: number, surface: IAutoMovieAcousticSurface): number =>
        sum + surface.area * surface.absorption,
      0,
    );
    const meanAbsorption: number = absorption / area;
    // A room that absorbs nothing and a room that absorbs everything both leave
    // the diffuse field without a value: one is unbounded, the other does not
    // exist. Either way the honest answer is a gap and not a number.
    const roomConstant: number | null =
      absorption === 0 || meanAbsorption === 1
        ? null
        : absorption / (1 - meanAbsorption);
    const deadRoom: IAutoMovieAnalysisMetricGap = {
      reason:
        "every surface of the room absorbs completely, so it has no diffuse field and no reverberation to measure",
      remedy:
        "declare the reflective surfaces the room actually has, or treat the space as a free field",
    };
    const liveRoom: IAutoMovieAnalysisMetricGap = {
      reason:
        "no surface of the room absorbs anything, so the reverberation time and the diffuse-field room constant are both unbounded rather than large",
      remedy:
        "declare the absorption of at least one surface, or read the room as perfectly reflective by intent",
    };
    const noDiffuseField: IAutoMovieAnalysisMetricGap =
      absorption === 0 ? liveRoom : deadRoom;

    const diffuse: number | null =
      roomConstant === null
        ? null
        : (powers.reduce((sum: number, power: number): number => sum + power, 0) *
            4) /
          roomConstant;
    const levels: number[] | null =
      diffuse === null || request.sources.length === 0
        ? null
        : direct.map(
            (field: number): number => 10 * Math.log10(field + diffuse),
          );
    const noField: IAutoMovieAnalysisMetricGap =
      request.sources.length === 0
        ? {
            reason:
              "the room declares no noise source, so there is no equipment sound pressure level to report",
            remedy:
              "declare the sound power of the plant serving this space, or stop requesting an equipment noise metric",
          }
        : noDiffuseField;
    const noReceiver: IAutoMovieAnalysisMetricGap = {
      reason:
        "the room declares no receiver, so no sound pressure level was evaluated anywhere",
      remedy: "declare at least one listening position inside the space",
    };
    // A decibel is a ratio, and the ratio of nothing has no logarithm. A source
    // whose declared power underflows to zero energy leaves a receiver with no
    // level at all, which is a gap and not the very large negative number the
    // arithmetic would otherwise hand back; a power that overflows is the same
    // fault at the other end of the range.
    const silent: boolean =
      levels !== null &&
      levels.some((level: number): boolean => level === -Infinity);
    const deafening: boolean =
      levels !== null &&
      levels.some((level: number): boolean => level === Infinity);
    const audible: number[] | null =
      levels === null || levels.length === 0 || silent || deafening
        ? null
        : levels;
    const levelGap: IAutoMovieAnalysisMetricGap | undefined =
      levels === null
        ? noField
        : levels.length === 0
          ? noReceiver
          : silent
            ? {
                reason:
                  "a receiver reads no acoustic energy at all, so its sound pressure level is not a number; every declared source is silent to the limits of double precision",
                remedy:
                  "declare the sound power the plant serving this space actually radiates",
              }
            : deafening
              ? {
                  reason:
                    "a receiver's acoustic energy exceeds the range of double precision, so its sound pressure level is not a number",
                  remedy:
                    "declare the sound power the plant serving this space actually radiates",
                }
              : undefined;

    const transmissionArea: number = request.partitions.reduce(
      (sum: number, partition: IAutoMovieAcousticPartition): number =>
        sum + partition.area,
      0,
    );
    const transmittance: number | null =
      request.partitions.length === 0
        ? null
        : request.partitions.reduce(
            (sum: number, partition: IAutoMovieAcousticPartition): number =>
              sum +
              partition.area * Math.pow(10, -partition.transmissionLoss / 10),
            0,
          ) / transmissionArea;

    function metric(
      entry: IAnalyzeAcousticsMetricEntry,
    ): IAutoMovieAnalysisMetric {
      return analysisMetric({
        key: entry.key,
        unit: entry.unit,
        value: entry.value,
        targets: request.targets,
        warnings,
        gap: entry.gap,
        status: entry.status,
      });
    }

    const metrics: IAutoMovieAnalysisMetric[] = [
      metric({ key: "room.absorptionArea", unit: "m2sab", value: absorption }),
      metric({
        key: "room.reverberationTime",
        unit: "s",
        // Sabine's decay is a statement about a diffuse field, so it is reported
        // exactly where one exists and nowhere else. A room that absorbs nothing
        // never stops ringing; a room that absorbs everything never rings at all,
        // and there the equation still hands back 0.161*V/A, a positive decay
        // time for an anechoic chamber. That number is an artefact of the model
        // rather than a property of the room, and reporting it beside a gap that
        // says the room has no reverberation would make one run answer its own
        // question twice.
        value:
          roomConstant === null
            ? null
            : (AutoMovieEngineSabineConstant * request.volume) / absorption,
        gap: roomConstant === null ? noDiffuseField : undefined,
      }),
      metric({
        key: "room.constant",
        unit: "m2",
        value: roomConstant,
        gap: roomConstant === null ? noDiffuseField : undefined,
      }),
      metric({
        key: "room.soundPressureLevel",
        unit: "dB",
        value:
          audible === null
            ? null
            : 10 *
              Math.log10(
                audible.reduce(
                  (sum: number, level: number): number =>
                    sum + Math.pow(10, level / 10),
                  0,
                ) / audible.length,
              ),
        gap: levelGap,
      }),
      metric({
        key: "room.soundPressureLevel.max",
        unit: "dB",
        value: audible === null ? null : Math.max(...audible),
        gap: levelGap,
      }),
      metric({
        key: "partition.compositeTransmissionLoss",
        unit: "dB",
        value:
          transmittance === null || transmittance === 0
            ? null
            : -10 * Math.log10(transmittance),
        gap:
          transmittance === null
            ? {
                reason:
                  "the study declares no partition, so there is no composite transmission loss to compute",
                remedy:
                  "declare the partitions enclosing the space and the sound reduction index of each",
              }
            : transmittance === 0
              ? {
                  reason:
                    "every declared partition transmits nothing at all, so the composite loss is unbounded rather than large",
                  remedy:
                    "declare the bounded sound reduction index each partition actually achieves",
                }
              : undefined,
      }),
      metric({
        key: "room.speechTransmissionIndex",
        unit: "ratio",
        value: null,
        gap: {
          reason:
            "a speech transmission index needs a modulation transfer function over an impulse response, and this host computes a broadband Sabine estimate only",
          remedy:
            "bind a room impulse-response adapter and record its result as its own run",
        },
        status: "unsupported",
      }),
    ];
    warnAnalysisTargetKeys({
      targets: request.targets,
      keys: metrics.map((entry: IAutoMovieAnalysisMetric): string => entry.key),
      warnings,
    });
    const samples: IAutoMovieAnalysisSample[] =
      audible === null
        ? []
        : request.receivers.map(
            (
              receiver: IAutoMovieAcousticReceiver,
              index: number,
            ): IAutoMovieAnalysisSample => ({
              id: receiver.id,
              key: "room.soundPressureLevel",
              position: receiver.position,
              value: audible[index]!,
            }),
          );

    return sealAnalysisRun({
      id: request.id,
      domain: "acoustic",
      subject: request.subject,
      inputRevision: request.inputRevision,
      solver: {
        id: "automovie.acoustic.sabine-diffuse-field",
        version: "1",
        model:
          "Sabine A=sum(S*alpha), T60=0.161V/A, room constant R=A/(1-alpha_mean), Lp=10log10(sum 10^(Lw/10)*(Q/(4 pi r^2)+4/R)), composite tau-weighted transmission loss; no impulse response, so speech intelligibility is unsupported",
      },
      settings: acousticSettings(request),
      outcome: { success: true, metrics, samples, warnings },
    });
  }

  /**
   * Measure direct sun, isotropic sky and point luminaires on one workplane.
   *
   * Beam illuminance projects direct normal illuminance onto the plane. Sky
   * illuminance scales diffuse horizontal illuminance by the visible fraction
   * of cosine-weighted hemispherical directions. A luminaire contributes
   * intensity times the incident cosine divided by squared distance. Shades can
   * block each path.
   *
   * An unobstructed upward-facing plane sees the full sky. A tilted or shaded
   * plane uses the requested sampling count. Ground reflection is unsupported.
   * An unsupported sky model yields an unsupported run, and a study with
   * neither a named instant nor a fitting yields a not-run result.
   *
   * A dark minimum leaves the contrast undefined. A light product or ratio past
   * the binary64 range reads as an infinity.
   */
  export function daylight(
    props: IAutoMovieAnalyzeDaylight.IProps,
  ): IAutoMovieAnalysisRun {
    const request: IAutoMovieDaylightRequest = props.request;
    const resolved: IAnalyzeDaylightResolved = resolveDaylightRequest(request);
    const instant: IAutoMovieEnvironmentInstant | null = resolved.instant;
    const solver: IAutoMovieAnalysisSolver = {
      id: "automovie.daylight.isotropic-sky",
      version: "1",
      model:
        "beam DNI*cos(i) with analytic convex occlusion, isotropic sky DHI*V by cosine-weighted hemisphere visibility, point luminaires I*cos/r^2; ground-reflected light excluded",
    };
    const contextSolids: IAutoMovieAnalysisSolid[] = AutoMovieEngineEnvironment.contextSolids(
      request.context,
    );
    const settings: string = daylightSettings(request, instant, contextSolids);
    const domain: "daylight" | "artificial-light" =
      instant === null ? "artificial-light" : "daylight";

    if (request.sky !== AutoMovieEngineDaylightSkyModel)
      return sealAnalysisRun({
        id: request.id,
        domain,
        subject: request.subject,
        inputRevision: request.inputRevision,
        solver,
        settings,
        outcome: {
          success: false,
          type: "unsupported",
          reason: `sky luminance model "${request.sky}" is not implemented by this solver`,
          remedy: `declare the "${AutoMovieEngineDaylightSkyModel}" sky model, or bind an external adapter that implements "${request.sky}" and record its result as its own run`,
        },
      });
    if (instant === null && request.luminaires.length === 0)
      return sealAnalysisRun({
        id: request.id,
        domain,
        subject: request.subject,
        inputRevision: request.inputRevision,
        solver,
        settings,
        outcome: {
          success: false,
          type: "not-run",
          reason:
            "the study declares neither an environmental instant nor a luminaire, so nothing emits light onto the workplane",
          remedy:
            "name an instant of the environment context, declare at least one luminaire, or stop requesting the study",
        },
      });

    const warnings: IAutoMovieAnalysisWarning[] = [];
    const solids: IAutoMovieAnalysisSolid[] = [
      ...contextSolids,
      ...request.shades,
    ];
    // The grid is planar, so every sample shares one normal and therefore one set
    // of sky directions, and whether a direction clears the reference ground
    // depends on the direction alone. Both are settled once instead of once per
    // point, which is what keeps a fine grid under a fine sky a study rather than
    // a wait.
    const sky: ((point: IAutoMovieVector3) => number) | null =
      instant === null
        ? null
        : skyIlluminance({
            normal: resolved.normal,
            ground: request.context.ground,
            count: request.diffuseSamples,
            illuminance: instant.diffuseHorizontalIlluminance,
            solids,
          });
    const beam: IAnalyzeDaylightBeam | null =
      instant === null
        ? null
        : {
            sun: AutoMovieEngineVector3.normalize(instant.sun),
            illuminance: instant.directNormalIlluminance,
          };
    const coincident: Set<string> = new Set<string>();
    const samples: IAutoMovieAnalysisSample[] = [];
    const direct: number[] = [];
    const diffuse: number[] = [];
    const artificial: number[] = [];

    for (let i: number = 0; i < request.workplane.countU; ++i)
      for (let j: number = 0; j < request.workplane.countV; ++j) {
        const point: IAutoMovieVector3 = gridPoint(
          request.workplane,
          resolved,
          i,
          j,
        );
        const sunlight: number =
          beam === null
            ? 0
            : beamIlluminance({
                point,
                normal: resolved.normal,
                solids,
                ...beam,
              });
        const skylight: number = sky === null ? 0 : sky(point);
        const lamp: number = artificialIlluminance({
          point,
          normal: resolved.normal,
          luminaires: request.luminaires,
          solids,
          warnings,
          coincident,
        });
        direct.push(sunlight);
        diffuse.push(skylight);
        artificial.push(lamp);
        samples.push({
          id: `${i}-${j}`,
          key: "workplane.total.illuminance",
          position: point,
          value: sunlight + skylight + lamp,
        });
      }

    const totals: number[] = samples.map(
      (sample: IAutoMovieAnalysisSample): number => sample.value,
    );
    const daylight: number[] = direct.map(
      (value: number, index: number): number => value + diffuse[index]!,
    );
    function metric(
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
    const noInstant: IAutoMovieAnalysisMetricGap = {
      reason:
        "the study declares no environmental instant, so no sun and no sky were read",
      remedy:
        "name an instant of the environment context to measure daylight on this plane",
    };
    const minimum: number = Math.min(...totals);
    const maximum: number = Math.max(...totals);
    const mean: number = average(totals);
    const skyMean: number = average(diffuse);

    const metrics: IAutoMovieAnalysisMetric[] = [
      metric(
        "workplane.direct.illuminance",
        "lx",
        instant === null ? null : average(direct),
        instant === null ? noInstant : undefined,
      ),
      metric(
        "workplane.skyDiffuse.illuminance",
        "lx",
        instant === null ? null : skyMean,
        instant === null ? noInstant : undefined,
      ),
      metric(
        "workplane.daylight.illuminance",
        "lx",
        instant === null ? null : average(daylight),
        instant === null ? noInstant : undefined,
      ),
      metric("workplane.artificial.illuminance", "lx", average(artificial)),
      metric("workplane.total.illuminance", "lx", mean),
      metric("workplane.total.illuminance.min", "lx", minimum),
      metric("workplane.total.illuminance.max", "lx", maximum),
      metric(
        "workplane.total.uniformity",
        "ratio",
        mean === 0 ? null : minimum / mean,
        mean === 0
          ? {
              reason:
                "the mean workplane illuminance is 0 lx, so a min/mean uniformity ratio is undefined",
              remedy:
                "light the plane, or read the min and max illuminance metrics directly",
            }
          : undefined,
      ),
      metric(
        "workplane.total.contrast",
        "ratio",
        minimum === 0 ? null : maximum / minimum,
        minimum === 0
          ? {
              reason:
                "the darkest workplane sample measures 0 lx, so a max/min contrast ratio is undefined",
              remedy:
                "raise the minimum illuminance, or judge the plane by its min and max illuminance metrics",
            }
          : undefined,
      ),
      metric(
        "workplane.daylightFactor",
        "%",
        instant === null || instant.diffuseHorizontalIlluminance === 0
          ? null
          : (skyMean / instant.diffuseHorizontalIlluminance) * 100,
        instant === null
          ? noInstant
          : instant.diffuseHorizontalIlluminance === 0
            ? {
                reason: `instant "${instant.id}" declares 0 lx of diffuse horizontal illuminance, so a daylight factor has no reference sky to divide by`,
                remedy:
                  "declare the unobstructed horizontal sky illuminance of the instant, or judge the plane by its absolute illuminance",
              }
            : undefined,
      ),
      metric(
        "workplane.groundReflected.illuminance",
        "lx",
        null,
        {
          reason:
            "this solver models the sky vault only; light reflected from the reference ground and from surrounding surfaces is not computed",
          remedy:
            "bind an inter-reflection adapter and record its result as its own run, or read this plane as a sky-component study",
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
      domain,
      subject: request.subject,
      inputRevision: request.inputRevision,
      solver,
      settings,
      outcome: { success: true, metrics, samples, warnings },
    });
  }

  /**
   * Estimate steady-state heat transfer and surface condensation as two runs
   * with the same settings.
   *
   * Series resistance adds the two films and every layer's thickness divided by
   * conductivity. The indoor-outdoor temperature difference multiplies the sum
   * of assembly area divided by resistance and bridge length times linear
   * transmittance. The surface temperature follows the interior film drop.
   *
   * An interior surface at or below the indoor Magnus dew point is at risk of
   * condensation. At zero humidity the dew point is unavailable. Solar gain and
   * interstitial condensation are unsupported. Without an outdoor design
   * temperature, both runs fail with type `not-run`.
   *
   * Malformed input throws. The Magnus approximation can extrapolate outside
   * its fit. Area-weighted means and the bridge share survive sums past the
   * binary64 range; any other measurement past it reads as an infinity.
   */
  export function envelope(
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
      humidity === 0
        ? null
        : AutoMovieEngineEnvironment.dewPoint(indoor, humidity);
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

  /**
   * Estimate ventilation and steady-state carbon dioxide for a well-mixed zone.
   *
   * The air change rate is 3,600 times supply flow divided by room volume.
   * Outdoor flow per person is 1,000 times supply flow divided by occupancy.
   * Steady-state parts per million add outdoor concentration to one million
   * times total occupant generation divided by supply flow.
   *
   * Missing supply flow leaves a gap in flow-dependent measurements, and zero
   * occupancy leaves per-person flow undefined. At zero flow, the concentration
   * gap distinguishes ongoing generation from no unique steady state.
   * Stagnation and velocity fields are unsupported. The run has no spatial
   * samples.
   *
   * Malformed input throws. Each rate divides first when its product would pass
   * the binary64 range.
   */
  export function spaceAir(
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

  /**
   * Validate half-space fields and unique IDs within one list of analysis
   * blockers.
   *
   * Solids are checked in order. A repeated ID or the first plane violation
   * throws with the supplied label and field path. Half-space field admission
   * leaves geometric boundedness and feasibility to the caller.
   */
  export function assertAnalysisSolids(
    solids: readonly IAutoMovieAnalysisSolid[],
    label: string,
  ): void {
    const seen: Set<string> = new Set<string>();
    for (const solid of solids) {
      if (seen.has(solid.id))
        throw new Error(`${label} id "${solid.id}" is declared twice`);
      seen.add(solid.id);
      const out: IAutoMovieViolationCollector = new AutoMovieEngineViolationCollector();
      validateSolidPlanes(solid.planes, `${label}.planes`, label, out);
      const validated: IAutoMovieValidation = out.toValidation();
      if (validated.success === false) {
        const first: IAutoMovieConstraintViolation = validated.violations[0]!;
        throw new Error(
          `${label} "${solid.id}" is malformed at ${first.path}: ${first.expected}`,
        );
      }
    }
  }

  /**
   * Admit a study's declared target list before solving.
   *
   * Each target requires a nonblank key and unit, a value, and at-least or
   * at-most comparison. Keys must be unique. The first offending declaration
   * throws in authored order.
   */
  export function assertAnalysisTargets(
    targets: readonly IAutoMovieAnalysisTarget[],
  ): void {
    const seen: Set<string> = new Set<string>();
    for (const target of targets) {
      if (target.key.trim().length === 0)
        throw new Error("an analysis target must name a non-blank metric key");
      if (target.unit.trim().length === 0)
        throw new Error(
          `analysis target "${target.key}" must state the unit its value is in`,
        );
      if (seen.has(target.key))
        throw new Error(
          `analysis target "${target.key}" is declared more than once`,
        );
      seen.add(target.key);
    }
  }

  /**
   * Compute the automovie.analysis-run.v1 SHA-256 digest of supplied run
   * contents.
   *
   * The input is an already shaped analysis record. Encoding uses fixed-field
   * JSON-array lines: the header, then metrics, samples and warnings in stored
   * order for a solved outcome, or reason and remedy for a refused outcome. An
   * existing digest field is ignored.
   *
   * The result has the `sha256:` prefix followed by lowercase hexadecimal
   * digits. JSON scalar spelling is part of the archive, including a single
   * spelling for signed zero.
   */
  export function analysisRunDigest(
    run: Omit<IAutoMovieAnalysisRun, "digest">,
  ): IAutoMovieAnalysisRun["digest"] {
    return AutoMovieEngineRenderTarget.autoMovieRenderDigest(
      runDigestText(run),
    );
  }

  /**
   * Project admitted targets into the analyzer's settings record.
   *
   * Return new records containing key, unit, value and comparison in that field
   * order. The authored target-list order is preserved.
   */
  export function analysisSettingsTargets(
    targets: readonly IAutoMovieAnalysisTarget[],
  ): IAutoMovieAnalysisTarget[] {
    return targets.map(
      (target: IAutoMovieAnalysisTarget): IAutoMovieAnalysisTarget => ({
        key: target.key,
        unit: target.unit,
        value: target.value,
        comparison: target.comparison,
      }),
    );
  }

  /**
   * Compare a finite measured value with a finite target in the same unit.
   *
   * At-least means value ≥ target. At-most means value ≤ target. Equality meets
   * either comparison.
   */
  export function analysisTargetMet(
    value: number,
    target: number,
    comparison: AutoMovieAnalysisComparison,
  ): boolean {
    return comparison === "at-least" ? value >= target : value <= target;
  }

  /**
   * Validate a daylight request and return its named instant and workplane
   * frame.
   *
   * The frame contains normalized in-plane axes and their normalized
   * right-handed cross product. Axes must have finite components and form a
   * nondegenerate plane. Workplane sizes must be positive, grid and diffuse
   * counts must be positive safe integers, and the grid must fit a run's sample
   * bound.
   *
   * The named instant is the context's own record, or null when the request
   * leaves it unset. Duplicate light IDs, negative intensities, malformed
   * shades and invalid targets throw alongside invalid context and workplane
   * fields.
   */
  export function resolveDaylightRequest(
    request: IAutoMovieDaylightRequest,
  ): IAutoMovieResolveDaylightRequest.IResult {
    for (const [label, value] of [
      ["subject", request.subject],
      ["input revision", request.inputRevision],
      ["sky model", request.sky],
    ] as const)
      if (value.trim().length === 0)
        throw new Error(`a daylight study must state a non-blank ${label}`);
    const validated: IAutoMovieValidation = AutoMovieEngineEnvironment.validateContext(
      {
        context: request.context,
      },
    );
    if (validated.success === false) {
      const first: IAutoMovieConstraintViolation = validated.violations[0]!;
      throw new Error(
        `daylight study "${request.id}" reads an invalid environment context at ${first.path}: ${first.expected}`,
      );
    }
    const instant: IAutoMovieEnvironmentInstant | null =
      request.instant === null
        ? null
        : AutoMovieEngineEnvironment.instant(request.context, request.instant);
    if (request.instant !== null && instant === null)
      throw new Error(
        `daylight study "${request.id}" names instant "${request.instant}", which the environment context does not declare`,
      );
    const workplane: IAutoMovieAnalysisWorkplane = request.workplane;
    for (const axis of ["sizeU", "sizeV"] as const)
      if (workplane[axis] <= 0)
        throw new Error(
          `workplane ${axis} must be above zero, but was ${workplane[axis]}`,
        );
    for (const axis of ["countU", "countV"] as const) {
      const count: number = workplane[axis];
      if (
        count < 1 ||
        count > Number.MAX_SAFE_INTEGER ||
        Math.floor(count) !== count
      )
        throw new Error(
          `workplane ${axis} must be a whole number at or above one, but was ${count}`,
        );
    }
    const cells: number = workplane.countU * workplane.countV;
    if (cells > AutoMovieEngineAnalysisMaxSamples)
      throw new Error(
        `a workplane grid of ${cells} cells exceeds the ${AutoMovieEngineAnalysisMaxSamples}-sample bound one run may carry; measure a coarser grid or split the plane`,
      );
    for (const key of ["axisU", "axisV"] as const) {
      if (AutoMovieEngineVector3.length(workplane[key]) <= EPSILON)
        throw new Error(`workplane ${key} must be a non-zero in-plane direction`);
    }
    const axisU: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      workplane.axisU,
    );
    const axisV: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      workplane.axisV,
    );
    const normal: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
      axisU,
      axisV,
    );
    if (AutoMovieEngineVector3.length(normal) <= EPSILON)
      throw new Error(
        "a workplane needs two non-parallel in-plane axes to have a normal",
      );
    const diffuseSamples: number = request.diffuseSamples;
    if (
      diffuseSamples < 1 ||
      diffuseSamples > Number.MAX_SAFE_INTEGER ||
      Math.floor(diffuseSamples) !== diffuseSamples
    )
      throw new Error(
        `a daylight study needs a positive whole sky sample count, but was ${diffuseSamples}`,
      );
    const luminaires: Set<string> = new Set<string>();
    for (const luminaire of request.luminaires) {
      if (luminaires.has(luminaire.id))
        throw new Error(`luminaire id "${luminaire.id}" is declared twice`);
      luminaires.add(luminaire.id);
      if (luminaire.intensity < 0)
        throw new Error(
          `luminaire "${luminaire.id}" intensity must be at or above zero, but was ${luminaire.intensity}`,
        );
    }
    assertAnalysisSolids(request.shades, "shading solid");
    assertAnalysisTargets(request.targets);
    return {
      instant,
      normal: AutoMovieEngineVector3.normalize(normal),
      axisU,
      axisV,
    };
  }

  /**
   * Validate an envelope request and return the selected context instant, or
   * null when none is named.
   *
   * Indoor relative humidity must be in the closed interval from zero to one.
   * Assembly areas, film resistances, layer thicknesses and conductivities, and
   * bridge lengths must be positive. Linear transmittance must be nonnegative.
   *
   * IDs are unique within each list and each bridge must reference a declared
   * assembly. Invalid context, instant, header, assembly, bridge or target
   * fields throw at admission.
   */
  export function resolveEnvelopeRequest(
    request: IAutoMovieEnvelopeRequest,
  ): IAutoMovieEnvironmentInstant | null {
    for (const [label, value] of [
      ["subject", request.subject],
      ["input revision", request.inputRevision],
    ] as const)
      if (value.trim().length === 0)
        throw new Error(`an envelope study must state a non-blank ${label}`);
    const validated: IAutoMovieValidation = AutoMovieEngineEnvironment.validateContext(
      {
        context: request.context,
      },
    );
    if (validated.success === false) {
      const first: IAutoMovieConstraintViolation = validated.violations[0]!;
      throw new Error(
        `envelope study "${request.id}" reads an invalid environment context at ${first.path}: ${first.expected}`,
      );
    }
    const instant: IAutoMovieEnvironmentInstant | null =
      request.instant === null
        ? null
        : AutoMovieEngineEnvironment.instant(request.context, request.instant);
    if (request.instant !== null && instant === null)
      throw new Error(
        `envelope study "${request.id}" names instant "${request.instant}", which the environment context does not declare`,
      );
    if (
      request.indoor.relativeHumidity < 0 ||
      request.indoor.relativeHumidity > 1
    )
      throw new Error(
        `indoor relative humidity must be a fraction within [0, 1], but was ${request.indoor.relativeHumidity}`,
      );
    if (request.assemblies.length === 0)
      throw new Error("an envelope study needs at least one assembly");
    if (request.assemblies.length > AutoMovieEngineAnalysisMaxSamples)
      throw new Error(
        `an envelope study carries one sample per assembly and may not exceed ${AutoMovieEngineAnalysisMaxSamples}, but had ${request.assemblies.length}`,
      );
    const assemblies: Set<string> = new Set<string>();
    for (const assembly of request.assemblies) {
      if (assemblies.has(assembly.id))
        throw new Error(`envelope assembly "${assembly.id}" is declared twice`);
      assemblies.add(assembly.id);
      for (const key of ["interiorFilm", "exteriorFilm", "area"] as const)
        if (assembly[key] <= 0)
          throw new Error(
            `envelope assembly "${assembly.id}" ${key} must be above zero, but was ${assembly[key]}`,
          );
      if (assembly.layers.length === 0)
        throw new Error(
          `envelope assembly "${assembly.id}" must declare at least one layer`,
        );
      const layers: Set<string> = new Set<string>();
      for (const layer of assembly.layers) {
        if (layers.has(layer.id))
          throw new Error(
            `layer "${layer.id}" of envelope assembly "${assembly.id}" is declared twice`,
          );
        layers.add(layer.id);
        for (const key of ["thickness", "conductivity"] as const)
          if (layer[key] <= 0)
            throw new Error(
              `layer "${layer.id}" ${key} must be above zero, but was ${layer[key]}`,
            );
      }
    }
    const bridges: Set<string> = new Set<string>();
    for (const bridge of request.bridges) {
      if (bridges.has(bridge.id))
        throw new Error(`thermal bridge "${bridge.id}" is declared twice`);
      bridges.add(bridge.id);
      if (!assemblies.has(bridge.assembly))
        throw new Error(
          `thermal bridge "${bridge.id}" runs along assembly "${bridge.assembly}", which the study does not declare`,
        );
      if (bridge.linearTransmittance < 0)
        throw new Error(
          `thermal bridge "${bridge.id}" linear transmittance must be at or above zero, but was ${bridge.linearTransmittance}`,
        );
      if (bridge.length <= 0)
        throw new Error(
          `thermal bridge "${bridge.id}" length must be above zero, but was ${bridge.length}`,
        );
    }
    assertAnalysisTargets(request.targets);
    return instant;
  }

  /**
   * Seal a typed run with its settings digest and content digest.
   *
   * Hash the settings text and admit the run contents before sealing. A refused
   * run throws with its ID and first field finding. The returned run borrows
   * solver and outcome records, so editing a covered field can invalidate its
   * seal.
   */
  export function sealAnalysisRun(
    props: IAutoMovieSealAnalysisRun.IProps,
  ): IAutoMovieAnalysisRun {
    const draft: Omit<IAutoMovieAnalysisRun, "digest"> = {
      version: 1,
      protocol: "automovie.analysis-run.v1",
      id: props.id,
      domain: props.domain,
      subject: props.subject,
      inputRevision: props.inputRevision,
      solver: props.solver,
      settings: AutoMovieEngineRenderTarget.autoMovieRenderDigest(
        props.settings,
      ),
      outcome: props.outcome,
    };
    const out: IAutoMovieViolationCollector = new AutoMovieEngineViolationCollector();
    validateAnalysisRunContents(draft, out);
    const validated: IAutoMovieValidation = out.toValidation();
    if (validated.success === false) {
      const first: IAutoMovieConstraintViolation = validated.violations[0]!;
      throw new Error(
        `analysis run "${props.id}" is invalid at ${first.path}: ${first.expected}`,
      );
    }
    return { ...draft, digest: analysisRunDigest(draft) };
  }

  /**
   * Roll up sealed analysis runs for one design revision.
   *
   * Supply a nonblank revision and at least one required domain. An invalid or
   * repeated run throws. Stale, unavailable or unmeasured results become gaps,
   * as do missing required domains. A missed target takes precedence over gaps,
   * and gaps yield incomplete when there are no misses.
   *
   * The gap maximum defaults to 16 and must be a positive safe integer. The
   * report lists gaps in run and metric order before missing domains in
   * domain-table order, counts omitted gaps and seals the listed report.
   */
  export function summarizeAnalysis(
    props: IAutoMovieSummarizeAnalysis.IProps,
  ): IAutoMovieAnalysisReport {
    if (props.revision.trim().length === 0)
      throw new Error(
        "an analysis report must state the design revision it is about",
      );
    const bound: number = props.maxGaps ?? AutoMovieEngineAnalysisReportMaxGaps;
    if (
      bound < 1 ||
      bound > Number.MAX_SAFE_INTEGER ||
      Math.floor(bound) !== bound
    )
      throw new Error(
        `analysis report gap bound must be a positive safe integer, but was ${bound}`,
      );
    if (props.required.length === 0)
      throw new Error(
        "an analysis report must require at least one domain; a report over nothing cannot clear anything",
      );

    const required: Set<AutoMovieAnalysisDomain> =
      new Set<AutoMovieAnalysisDomain>(props.required);

    const rollups: Map<AutoMovieAnalysisDomain, IAutoMovieAnalysisDomainRollup> =
      new Map<AutoMovieAnalysisDomain, IAutoMovieAnalysisDomainRollup>(
        AutoMovieEngineAnalysisDomains.map(
          (
            domain: AutoMovieAnalysisDomain,
          ): [AutoMovieAnalysisDomain, IAutoMovieAnalysisDomainRollup] => [
            domain,
            {
              domain,
              runs: 0,
              solved: 0,
              unsupported: 0,
              notRun: 0,
              stale: 0,
              metrics: 0,
              measured: 0,
              meets: 0,
              misses: 0,
              required: required.has(domain),
            },
          ],
        ),
      );
    const listed: IAutoMovieAnalysisGap[] = [];
    let total: number = 0;
    function gap(entry: IAutoMovieAnalysisGap): void {
      ++total;
      if (listed.length < bound) listed.push(entry);
    }
    const seen: Set<string> = new Set<string>();
    for (const run of props.runs) {
      const validated: IAutoMovieValidation = validateAnalysisRun({
        run,
      });
      if (validated.success === false) {
        const first: IAutoMovieConstraintViolation = validated.violations[0]!;
        throw new Error(
          `analysis run "${run.id}" cannot be reported at ${first.path}: ${first.expected}`,
        );
      }
      if (seen.has(run.id))
        throw new Error(`analysis run id "${run.id}" is reported more than once`);
      seen.add(run.id);
      const rollup: IAutoMovieAnalysisDomainRollup = rollups.get(run.domain)!;
      ++rollup.runs;
      if (run.inputRevision !== props.revision) {
        ++rollup.stale;
        gap({
          run: run.id,
          domain: run.domain,
          metric: null,
          status: "not-run",
          reason: `run "${run.id}" read design revision "${run.inputRevision}" while the design is at "${props.revision}"`,
          remedy: `re-run the ${run.domain} analysis against revision "${props.revision}"`,
        });
        continue;
      }
      if (!run.outcome.success) {
        if (run.outcome.type === "unsupported") ++rollup.unsupported;
        else ++rollup.notRun;
        gap({
          run: run.id,
          domain: run.domain,
          metric: null,
          status: run.outcome.type,
          reason: run.outcome.reason,
          remedy: run.outcome.remedy,
        });
        continue;
      }
      ++rollup.solved;
      run.outcome.metrics.forEach((metric: IAutoMovieAnalysisMetric): void => {
        ++rollup.metrics;
        if (metric.value === null) {
          gap({
            run: run.id,
            domain: run.domain,
            metric: metric.key,
            status: metric.status === "unsupported" ? "unsupported" : "not-run",
            reason: metric.gap!.reason,
            remedy: metric.gap!.remedy,
          });
          return;
        }
        ++rollup.measured;
        if (metric.status === "meets") ++rollup.meets;
        else if (metric.status === "misses") ++rollup.misses;
      });
    }

    for (const domain of AutoMovieEngineAnalysisDomains) {
      const rollup: IAutoMovieAnalysisDomainRollup = rollups.get(domain)!;
      if (rollup.required && rollup.runs === 0)
        gap({
          run: null,
          domain,
          metric: null,
          status: "not-run",
          reason: `the production requires ${AutoMovieEngineText.withArticle(domain)} answer and no run was submitted`,
          remedy: `run ${AutoMovieEngineText.withArticle(domain)} analysis against revision "${props.revision}", or stop requiring the domain`,
        });
    }

    const domains: IAutoMovieAnalysisDomainRollup[] =
      AutoMovieEngineAnalysisDomains.map(
        (domain: AutoMovieAnalysisDomain): IAutoMovieAnalysisDomainRollup =>
          rollups.get(domain)!,
      );
    const status: IAutoMovieAnalysisReport["status"] = domains.some(
      (rollup: IAutoMovieAnalysisDomainRollup): boolean => rollup.misses > 0,
    )
      ? "misses"
      : total > 0
        ? "incomplete"
        : "meets";
    const report: Omit<IAutoMovieAnalysisReport, "digest"> = {
      version: 1,
      protocol: "automovie.analysis-report.v1",
      status,
      revision: props.revision,
      domains,
      gaps: listed,
      omittedGaps: total - listed.length,
    };
    return {
      ...report,
      digest: AutoMovieEngineRenderTarget.autoMovieRenderDigest(
        [
          JSON.stringify([
            report.protocol,
            report.version,
            report.status,
            report.revision,
          ]),
          ...domains.map((rollup: IAutoMovieAnalysisDomainRollup): string =>
            JSON.stringify([
              rollup.domain,
              rollup.runs,
              rollup.solved,
              rollup.unsupported,
              rollup.notRun,
              rollup.stale,
              rollup.metrics,
              rollup.measured,
              rollup.meets,
              rollup.misses,
              rollup.required,
            ]),
          ),
          ...listed.map((entry: IAutoMovieAnalysisGap): string =>
            JSON.stringify([
              entry.run,
              entry.domain,
              entry.metric,
              entry.status,
              entry.reason,
              entry.remedy,
            ]),
          ),
          JSON.stringify(report.omittedGaps),
        ].join("\n"),
      ),
    };
  }

  /**
   * Check a typed analysis run, its content seal and an optional revision.
   *
   * Findings are rooted at $input. The operation checks run contents, then the
   * lowercase SHA-256 digest and its match, then the optional revision. A
   * revision mismatch reports the record as stale.
   */
  export function validateAnalysisRun(
    props: IAutoMovieValidateAnalysisRun.IProps,
  ): IAutoMovieValidation {
    const run: IAutoMovieAnalysisRun = props.run;
    const out: IAutoMovieViolationCollector = new AutoMovieEngineViolationCollector();
    validateAnalysisRunContents(run, out);
    if (!AutoMovieEngineSha256DigestPattern.test(run.digest))
      out.push(
        "type",
        "$input.digest",
        `analysis run digest must be a lowercase "sha256:" hex digest, but was ${String(run.digest)}`,
        run.digest,
      );
    const expected: string = analysisRunDigest(run);
    if (run.digest !== expected)
      out.push(
        "type",
        "$input.digest",
        `analysis run digest ${run.digest} does not seal its own contents ${expected}`,
        run.digest,
      );
    if (props.revision !== undefined && run.inputRevision !== props.revision)
      out.push(
        "type",
        "$input.inputRevision",
        `analysis run read design revision "${run.inputRevision}" while the design is at "${props.revision}"; the result is stale`,
        run.inputRevision,
      );
    return out.toValidation();
  }

  /**
   * Append semantic findings for the contents of a typed analysis run.
   *
   * The caller owns the collector and checks the run seal separately. The
   * header, settings and outcome are checked in field order. Measured values,
   * judged targets, sample positions and sample values must be finite. A null
   * metric value requires a gap and carries no target.
   *
   * A solved run requires a metric and at most 4,096 samples. Each sample names
   * a measured metric from the same run. Use the enclosing schema gate to admit
   * the nested record shape first.
   */
  export function validateAnalysisRunContents(
    run: Omit<IAutoMovieAnalysisRun, "digest">,
    out: IAutoMovieViolationAppendRangeTextSink,
  ): void {
    const root: string = "$input";
    if (run.version !== 1)
      out.push(
        "type",
        `${root}.version`,
        `analysis run schema version must be 1, but was ${run.version}`,
        run.version,
      );
    if (run.protocol !== "automovie.analysis-run.v1")
      out.push(
        "type",
        `${root}.protocol`,
        `analysis run protocol must be "automovie.analysis-run.v1", but was ${String(run.protocol)}`,
        run.protocol,
      );
    out.nonEmpty(`${root}.subject`, run.subject, "analysis run subject");
    out.nonEmpty(
      `${root}.inputRevision`,
      run.inputRevision,
      "analysis run input revision",
    );

    out.nonEmpty(
      `${root}.solver.version`,
      run.solver.version,
      "solver version",
    );
    out.nonEmpty(
      `${root}.solver.model`,
      run.solver.model,
      "solver governing model",
    );
    if (!AutoMovieEngineSha256DigestPattern.test(run.settings))
      out.push(
        "type",
        `${root}.settings`,
        `analysis run settings must be a lowercase "sha256:" hex digest, but was ${String(run.settings)}`,
        run.settings,
      );

    const outcome: IAutoMovieAnalysisOutcome = run.outcome;
    if (outcome.success) {
      if (outcome.metrics.length === 0)
        out.push(
          "range",
          `${root}.outcome.metrics`,
          'a "solved" run must carry at least one metric; report an empty result as "not-run" or "unsupported"',
          outcome.metrics,
        );
      const measured: Set<string> = new Set<string>();
      const keys: Set<string> = new Set<string>();
      for (let index: number = 0; index < outcome.metrics.length; ++index) {
        const metric: IAutoMovieAnalysisMetric | undefined =
          outcome.metrics[index];
        const path: string = `${root}.outcome.metrics[${index}]`;
        if (metric === undefined) {
          out.push(
            "type",
            path,
            "a resident metric slot must contain its declared record",
            metric,
          );
          continue;
        }
        out.nonEmpty(`${path}.key`, metric.key, "metric key");
        out.nonEmpty(`${path}.unit`, metric.unit, "metric unit");
        if (keys.has(metric.key))
          out.push(
            "type",
            `${path}.key`,
            `metric key "${metric.key}" must be unique within a run`,
            metric.key,
          );
        keys.add(metric.key);
        validateMetric(metric, path, out);
        if (metric.value !== null) measured.add(metric.key);
      }

      if (outcome.samples.length > AutoMovieEngineAnalysisMaxSamples)
        out.push(
          "range",
          `${root}.outcome.samples`,
          `an analysis run carries at most ${AutoMovieEngineAnalysisMaxSamples} spatial samples, but had ${outcome.samples.length}`,
          outcome.samples.length,
        );
      const sampleIds: Set<string> = new Set<string>();
      for (let index: number = 0; index < outcome.samples.length; ++index) {
        const sample: IAutoMovieAnalysisSample | undefined =
          outcome.samples[index];
        const path: string = `${root}.outcome.samples[${index}]`;
        if (sample === undefined) {
          out.push(
            "type",
            path,
            "a resident sample slot must contain its declared record",
            sample,
          );
          continue;
        }
        if (sampleIds.has(sample.id))
          out.push(
            "type",
            `${path}.id`,
            `sample id "${sample.id}" must be unique within a run`,
            sample.id,
          );
        sampleIds.add(sample.id);
        if (!measured.has(sample.key))
          out.push(
            "type",
            `${path}.key`,
            `sample field "${sample.key}" names no metric of this run that produced a value; a field cannot be drawn for a measurement nobody made`,
            sample.key,
          );
        out.range(
          `${path}.value`,
          sample.value,
          -Number.MAX_VALUE,
          Number.MAX_VALUE,
          "sample value",
        );
        for (const axis of ["x", "y", "z"] as const)
          out.range(
            `${path}.position.${axis}`,
            sample.position[axis],
            -Number.MAX_VALUE,
            Number.MAX_VALUE,
            "sample position",
          );
      }

      for (let index: number = 0; index < outcome.warnings.length; ++index) {
        const warning: IAutoMovieAnalysisWarning | undefined =
          outcome.warnings[index];
        const path: string = `${root}.outcome.warnings[${index}]`;
        if (warning === undefined) {
          out.push(
            "type",
            path,
            "a resident warning slot must contain its declared record",
            warning,
          );
          continue;
        }
        out.nonEmpty(`${path}.code`, warning.code, "warning code");
        out.nonEmpty(`${path}.detail`, warning.detail, "warning detail");
        if (warning.subject !== null && warning.subject.trim() === "")
          out.push(
            "type",
            `${path}.subject`,
            "warning subject must be null or non-blank",
            warning.subject,
          );
      }
    } else if (outcome.type === "unsupported" || outcome.type === "not-run") {
      out.nonEmpty(
        `${root}.outcome.reason`,
        outcome.reason,
        `a "${outcome.type}" run reason`,
      );
      out.nonEmpty(
        `${root}.outcome.remedy`,
        outcome.remedy,
        `a "${outcome.type}" run remedy`,
      );
    } else {
      const status: unknown = (outcome as { status: unknown }).status;
      out.push(
        "type",
        `${root}.outcome.status`,
        `unknown analysis outcome status "${String(status)}"`,
        status,
      );
    }
  }

  /**
   * Append field violations for the planes of one convex blocker to the
   * caller's sink.
   *
   * Each plane represents dot(normal, point) at or below offset. The array must
   * contain at least AutoMovieEngineAnalysisMinSolidPlanes slots. Each slot
   * must hold a record with a finite offset and a finite normal length above
   * 1e-12.
   *
   * Findings use the supplied path and label. This field validation leaves
   * geometric feasibility and boundedness to the caller.
   */
  export function validateSolidPlanes(
    planes: readonly IAutoMovieHalfSpacePlane[],
    path: string,
    label: string,
    out: IAutoMovieViolationAppendSink.IDirection,
  ): void {
    if (planes.length < AutoMovieEngineAnalysisMinSolidPlanes)
      out.push(
        "range",
        path,
        `a convex ${label} needs at least ${AutoMovieEngineAnalysisMinSolidPlanes} half-spaces to bound a solid, but had ${planes.length}`,
        planes.length,
      );
    for (let index: number = 0; index < planes.length; ++index) {
      const plane: IAutoMovieHalfSpacePlane | undefined = planes[index];
      const slotPath: string = `${path}[${index}]`;
      if (plane === undefined) {
        out.push(
          "type",
          slotPath,
          "a resident plane slot must contain its declared record",
          plane,
        );
        continue;
      }
      out.direction(
        `${path}[${index}].normal`,
        plane.normal,
        `${label} plane normal`,
      );
    }
  }

  /**
   * Append a target-key-unknown warning for each unmatched target, in declared
   * order.
   *
   * Supply every metric key the study reports, including metrics with no
   * measured value and keys from each run of a multi-run study. A matched gap
   * remains visible in its own metric.
   */
  export function warnAnalysisTargetKeys(
    props: IAutoMovieWarnAnalysisTargetKeys.IProps,
  ): void {
    const reported: Set<string> = new Set<string>(props.keys);
    for (const target of props.targets)
      if (!reported.has(target.key))
        props.warnings.push({
          code: "target-key-unknown",
          detail: `target for "${target.key}" names no metric this study reports; the target was ignored`,
          subject: target.key,
        });
  }
  /**
   * Prepare an isotropic sky contribution and return a function that measures
   * it at a world point.
   *
   * The function scales diffuse horizontal illuminance by the fraction of all
   * sampled directions that are above the reference ground and remain
   * unobstructed. Every direction counts in the denominator. An unobstructed
   * upward-facing plane sees the full sky, while tilted and shaded planes use a
   * finite estimate.
   *
   * If multiplying a finite illuminance by the visible count overflows, the
   * function multiplies by the visible fraction instead.
   *
   * Direction count and plane normal follow the hemisphere sampler's input
   * domain.
   */
  export function skyIlluminance(
    props: IAutoMovieSkyIlluminance.IProps,
  ): (point: IAutoMovieVector3) => number {
    const open: IAutoMovieVector3[] = AutoMovieEngineEnvironment.hemisphereDirections({
      normal: props.normal,
      count: props.count,
    }).filter((direction: IAutoMovieVector3): boolean =>
      AutoMovieEngineEnvironment.skyward(direction, props.ground),
    );
    return (point: IAutoMovieVector3): number => {
      let visible: number = 0;
      for (const direction of open)
        if (
          !AutoMovieEngineEnvironment.rayObstructed({
            origin: point,
            direction,
            solids: props.solids,
            maxDistance: Infinity,
          })
        )
          ++visible;
      const illuminance: number = props.illuminance;
      const scaled: number = illuminance * visible;
      return Math.abs(scaled) !== Infinity || Math.abs(illuminance) === Infinity
        ? scaled / props.count
        : illuminance * (visible / props.count);
    };
  }

  /*
   * Distances this short or shorter are the same point.
   */
  const EPSILON: number = 1e-12;

  /*
   * Sum precomputed source power times directivity over 4_pi_r^2 at one receiver,
   * refusing distances at or below 1e-12 metres. Typed admitted positions and
   * matching source/power order are premises; intermediate overflow or underflow
   * is not repaired.
   *
   * One source scan reuses the study's powers and retains only a scalar
   * accumulator; the caller owns the borrowed lists and handles nonfinite derived
   * levels.
   */
  function directField(
    sources: readonly IAutoMovieAcousticSource[],
    powers: readonly number[],
    receiver: IAutoMovieAcousticReceiver,
  ): number {
    let energy: number = 0;
    sources.forEach((source: IAutoMovieAcousticSource, index: number): void => {
      const distance: number = AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(receiver.position, source.position),
      );
      if (distance <= EPSILON)
        throw new Error(
          `acoustic receiver "${receiver.id}" sits on source "${source.id}", where the inverse square law has no value`,
        );
      energy +=
        (powers[index]! * source.directivity) /
        (4 * Math.PI * distance * distance);
    });
    return energy;
  }

  /*
   * Check headers, positive volume/surface areas, absorption fractions,
   * nonnegative transmission loss and source fields and receiver positions;
   * per-list ids are unique and receiver count is capped. Throws the first defect
   * without modifying inputs; nested typed shape is assumed and derived energy is
   * unchecked.
   *
   * Linear member/target scans use per-list id sets, released on return or throw;
   * no validation result persists across studies.
   */
  function validateAcousticRequest(request: IAutoMovieAcousticRequest): void {
    for (const [label, value] of [
      ["subject", request.subject],
      ["input revision", request.inputRevision],
    ] as const)
      if (value.trim().length === 0)
        throw new Error(`an acoustic study must state a non-blank ${label}`);
    if (request.volume <= 0)
      throw new Error(
        `a room volume must be above zero, but was ${request.volume}`,
      );
    if (request.surfaces.length === 0)
      throw new Error("an acoustic study needs at least one absorbing surface");
    const surfaces: Set<string> = new Set<string>();
    for (const surface of request.surfaces) {
      if (surfaces.has(surface.id))
        throw new Error(`acoustic surface "${surface.id}" is declared twice`);
      surfaces.add(surface.id);
      if (surface.area <= 0)
        throw new Error(
          `acoustic surface "${surface.id}" area must be above zero, but was ${surface.area}`,
        );
      if (surface.absorption < 0 || surface.absorption > 1)
        throw new Error(
          `acoustic surface "${surface.id}" absorption must be a fraction within [0, 1], but was ${surface.absorption}`,
        );
    }
    const partitions: Set<string> = new Set<string>();
    for (const partition of request.partitions) {
      if (partitions.has(partition.id))
        throw new Error(`acoustic partition "${partition.id}" is declared twice`);
      partitions.add(partition.id);
      if (partition.area <= 0)
        throw new Error(
          `acoustic partition "${partition.id}" area must be above zero, but was ${partition.area}`,
        );
      if (partition.transmissionLoss < 0)
        throw new Error(
          `acoustic partition "${partition.id}" transmission loss must be at or above zero, because a partition cannot transmit more energy than reaches it, but was ${partition.transmissionLoss}`,
        );
    }
    const sources: Set<string> = new Set<string>();
    for (const source of request.sources) {
      if (sources.has(source.id))
        throw new Error(`acoustic source "${source.id}" is declared twice`);
      sources.add(source.id);
      if (source.directivity <= 0)
        throw new Error(
          `acoustic source "${source.id}" directivity must be above zero, but was ${source.directivity}`,
        );
    }
    if (request.receivers.length > AutoMovieEngineAnalysisMaxSamples)
      throw new Error(
        `an acoustic study carries one sample per receiver and may not exceed ${AutoMovieEngineAnalysisMaxSamples}, but had ${request.receivers.length}`,
      );
    const receivers: Set<string> = new Set<string>();
    for (const receiver of request.receivers) {
      if (receivers.has(receiver.id))
        throw new Error(`acoustic receiver "${receiver.id}" is declared twice`);
      receivers.add(receiver.id);
    }
    assertAnalysisTargets(request.targets);
  }

  /*
   * Serialize the study's physical fields and projected targets in fixed
   * list/field order, omitting run header identity. Position records are borrowed
   * into the serialization, so extra fields or custom serialization hooks on them
   * can affect text; this is not arbitrary-object canonicalization.
   *
   * Linear encoded-entry/text work creates temporary mapped records and one
   * returned string, with no cache or retained request after hashing.
   */
  function acousticSettings(request: IAutoMovieAcousticRequest): string {
    return JSON.stringify({
      volume: request.volume,
      surfaces: request.surfaces.map(
        (surface: IAutoMovieAcousticSurface): IAutoMovieAcousticSurface => ({
          id: surface.id,
          area: surface.area,
          absorption: surface.absorption,
        }),
      ),
      partitions: request.partitions.map(
        (
          partition: IAutoMovieAcousticPartition,
        ): IAutoMovieAcousticPartition => ({
          id: partition.id,
          area: partition.area,
          transmissionLoss: partition.transmissionLoss,
        }),
      ),
      sources: request.sources.map(
        (source: IAutoMovieAcousticSource): IAutoMovieAcousticSource => ({
          id: source.id,
          position: source.position,
          soundPower: source.soundPower,
          directivity: source.directivity,
        }),
      ),
      receivers: request.receivers.map(
        (receiver: IAutoMovieAcousticReceiver): IAutoMovieAcousticReceiver => ({
          id: receiver.id,
          position: receiver.position,
        }),
      ),
      targets: analysisSettingsTargets(request.targets),
    });
  }

  interface IAnalyzeAcousticsMetricEntry {
    key: string;
    unit: string;
    value: number | null;
    gap?: IAutoMovieAnalysisMetricGap;
    status?: "unsupported" | "not-run";
  }

  /*
   * Multiply declared beam illuminance by positive normal/sun incidence,
   * returning zero behind the face or when the convex-solid union blocks the sky
   * ray. Unit resolved directions are the caller premise; this helper does not
   * admit nonfinite arithmetic.
   *
   * One incidence check and at most one O(total solid planes) ray test allocate
   * only ray props, with no cached visibility or retained point.
   */
  function beamIlluminance(props: IBeamIlluminanceProps): number {
    const incidence: number = AutoMovieEngineVector3.dot(
      props.normal,
      props.sun,
    );
    if (incidence <= 0) return 0;
    if (
      AutoMovieEngineEnvironment.rayObstructed({
        origin: props.point,
        direction: props.sun,
        solids: props.solids,
        maxDistance: Infinity,
      })
    )
      return 0;
    return props.illuminance * incidence;
  }

  /*
   * Place cell (i,j) at half-cell offsets on the request's normalized U/V axes,
   * in model metres from its origin. Admitted positive dimensions/counts and
   * in-range loop indices are premises; oblique axes form a parallelogram and
   * finite inputs do not guarantee finite sums.
   *
   * Constant arithmetic returns a new vector without changing or retaining the
   * borrowed workplane/frame.
   */
  function gridPoint(
    workplane: IAutoMovieAnalysisWorkplane,
    plane: IGridPointPlane,
    i: number,
    j: number,
  ): IAutoMovieVector3 {
    const u: number = ((i + 0.5) * workplane.sizeU) / workplane.countU;
    const v: number = ((j + 0.5) * workplane.sizeV) / workplane.countV;
    return {
      x: workplane.origin.x + plane.axisU.x * u + plane.axisV.x * v,
      y: workplane.origin.y + plane.axisU.y * u + plane.axisV.y * v,
      z: workplane.origin.z + plane.axisU.z * u + plane.axisV.z * v,
    };
  }

  /*
   * Sum then divide a nonempty illuminance list in stored order; the positive
   * admitted grid count supplies nonemptiness. This binary64 mean has ordinary
   * summation error.
   *
   * At most two O(N) folds use constant extra storage, with no copy, cache or
   * retained list.
   */
  function average(values: readonly number[]): number {
    const sum: number = values.reduce(
      (total: number, value: number): number => total + value,
      0,
    );
    // Finite illuminances can sum past binary64 although their mean cannot, so
    // an overflowed sum is folded again from terms divided first. An infinite
    // term keeps the mean infinite either way.
    return Math.abs(sum) !== Infinity
      ? sum / values.length
      : values.reduce(
          (total: number, value: number): number => total + value / values.length,
          0,
        );
  }

  interface IAnalyzeDaylightResolved {
    instant: IAutoMovieEnvironmentInstant | null;
    normal: IAutoMovieVector3;
    axisU: IAutoMovieVector3;
    axisV: IAutoMovieVector3;
  }

  interface IAnalyzeDaylightBeam {
    sun: IAutoMovieVector3;
    illuminance: number;
  }

  interface IBeamIlluminanceProps {
    point: IAutoMovieVector3;
    normal: IAutoMovieVector3;
    sun: IAutoMovieVector3;
    illuminance: number;
    solids: readonly IAutoMovieAnalysisSolid[];
  }

  interface IGridPointPlane {
    axisU: IAutoMovieVector3;
    axisV: IAutoMovieVector3;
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

  /*
   * Encode the covered run fields as fixed-order JSON-array lines, borrowing
   * typed data without admission. Solved outcomes emit metric/sample/warning
   * rows; other outcomes emit reason/remedy. Work and temporary line/text storage
   * scale with encoded characters and entries; no encoding or verdict is cached,
   * and only the text escapes to the digest caller.
   */
  function runDigestText(run: Omit<IAutoMovieAnalysisRun, "digest">): string {
    const lines: string[] = [
      JSON.stringify([
        run.protocol,
        run.version,
        run.id,
        run.domain,
        run.subject,
        run.inputRevision,
        run.solver.id,
        run.solver.version,
        run.solver.model,
        run.settings,
        run.outcome.success ? "solved" : run.outcome.type,
      ]),
    ];
    if (run.outcome.success) {
      run.outcome.metrics.forEach((metric: IAutoMovieAnalysisMetric): void => {
        lines.push(
          JSON.stringify([
            metric.key,
            metric.unit,
            metric.value,
            metric.target,
            metric.comparison,
            metric.status,
            metric.gap?.reason ?? null,
            metric.gap?.remedy ?? null,
          ]),
        );
      });
      run.outcome.samples.forEach((sample: IAutoMovieAnalysisSample): void => {
        lines.push(
          JSON.stringify([
            sample.id,
            sample.key,
            sample.position.x,
            sample.position.y,
            sample.position.z,
            sample.value,
          ]),
        );
      });
      run.outcome.warnings.forEach(
        (warning: IAutoMovieAnalysisWarning): void => {
          lines.push(
            JSON.stringify([warning.code, warning.subject, warning.detail]),
          );
        },
      );
    } else lines.push(JSON.stringify([run.outcome.reason, run.outcome.remedy]));
    return lines.join("\n");
  }

  /*
   * Check one metric's value, gap, target and verdict against each other under
   * the typed nested-record premise.
   *
   * A null value requires an unsupported/not-run status and a nonblank
   * reason/remedy; a present value requires a measurement, no gap and either
   * no target or a target with one of the two inclusive directions. Judged
   * status is derived again from that direction, with no key exception, numerical
   * tolerance or unit conversion.
   *
   * The received-run validator and seal reach this private helper through the
   * same contents walk and collector. Errors use the supplied metric path, while
   * arbitrary nested containers remain outside this semantic check.
   *
   * Scalar work is constant per metric and nonblank string checks depend on
   * character counts; no other metric is searched. Each contents pass revalidates
   * the mutable record with no retained verdict. Appended violations may
   * reference metric fragments and remain owned by the caller's collector.
   */
  function validateMetric(
    metric: IAutoMovieAnalysisMetric,
    path: string,
    out: IAutoMovieViolationAppendTextSink,
  ): void {
    if (metric.value === null) {
      if (metric.status !== "unsupported" && metric.status !== "not-run")
        out.push(
          "type",
          `${path}.status`,
          `metric "${metric.key}" produced no value, so its status must be "unsupported" or "not-run", but was ${String(metric.status)}`,
          metric.status,
        );
      if (metric.gap === null)
        out.push(
          "type",
          `${path}.gap`,
          `metric "${metric.key}" produced no value and must state the reason and the remedy`,
          metric.gap,
        );
      else {
        out.nonEmpty(
          `${path}.gap.reason`,
          metric.gap.reason,
          "metric gap reason",
        );
        out.nonEmpty(
          `${path}.gap.remedy`,
          metric.gap.remedy,
          "metric gap remedy",
        );
      }
      if (metric.target !== null)
        out.push(
          "type",
          `${path}.target`,
          `metric "${metric.key}" produced no value, so it cannot be compared to a target`,
          metric.target,
        );
      if (metric.comparison !== null)
        out.push(
          "type",
          `${path}.comparison`,
          `metric "${metric.key}" produced no value, so it carries no comparison`,
          metric.comparison,
        );
      return;
    }
    if (metric.gap !== null)
      out.push(
        "type",
        `${path}.gap`,
        `metric "${metric.key}" carries a value, so it cannot also carry a gap`,
        metric.gap,
      );
    if (metric.status === "untargeted") {
      if (metric.target !== null || metric.comparison !== null)
        out.push(
          "type",
          `${path}.target`,
          `metric "${metric.key}" is untargeted, so it must carry neither a target nor a comparison`,
          metric.target,
        );
      return;
    }
    // The metric record does not tie its status to its value, so a valued
    // metric that reports a value-less status is refused here.
    if (metric.status !== "meets" && metric.status !== "misses") {
      out.push(
        "type",
        `${path}.status`,
        `metric "${metric.key}" carries a value, so its status must be "meets", "misses" or "untargeted", but was ${metric.status}`,
        metric.status,
      );
      return;
    }
    if (metric.target === null || metric.comparison === null) {
      out.push(
        "type",
        `${path}.target`,
        `metric "${metric.key}" reports "${metric.status}", so it must carry the target and the direction it was judged against`,
        metric.target,
      );
      return;
    }

    const verdict: "meets" | "misses" = analysisTargetMet(
      metric.value,
      metric.target,
      metric.comparison,
    )
      ? "meets"
      : "misses";
    if (verdict !== metric.status)
      out.push(
        "type",
        `${path}.status`,
        `metric "${metric.key}" reports "${metric.status}" while ${metric.value} ${metric.comparison} ${metric.target} ${verdict === "meets" ? "holds" : "fails"}`,
        metric.status,
      );
  }
}
