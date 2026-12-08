import {
  IAutoMovieAnalysisMetric,
  IAutoMovieAnalysisMetricGap,
  IAutoMovieAnalysisRun,
  IAutoMovieAnalysisSample,
  IAutoMovieAnalysisSolver,
  IAutoMovieAnalysisWarning,
  IAutoMovieEnvironmentInstant,
  IAutoMovieVector3,
  type IAutoMovieAnalysisSolid,
  type IAutoMovieAnalyzeDaylight,
  type IAutoMovieDaylightRequest,
} from "@automovie/interface";

import { AutoMovieEngineDaylightSkyModel } from "../../analysis/AutoMovieEngineDaylightSkyModel";
import { analysisMetric } from "../analysis-run/analysisMetric";
import { sealAnalysisRun } from "../analysis-run/sealAnalysisRun";
import { warnAnalysisTargetKeys } from "../analysis-run/warnAnalysisTargetKeys";
import { environmentContextSolids } from "../environment-context/environmentContextSolids";
import { artificialIlluminance } from "../lighting-analysis/artificialIlluminance";
import { daylightSettings } from "../lighting-analysis/daylightSettings";
import { normalize } from "../vectors/vector3/normalize";
import type { IAnalyzeDaylightBeam } from "./IAnalyzeDaylightBeam";
import type { IAnalyzeDaylightResolved } from "./IAnalyzeDaylightResolved";
import { averageIlluminance } from "./averageIlluminance";
import { beamIlluminance } from "./beamIlluminance";
import { gridPoint } from "./gridPoint";
import { resolveDaylightRequest } from "./resolveDaylightRequest";
import { skyIlluminance } from "./skyIlluminance";

export function analyzeDaylight(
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
  const contextSolids: IAutoMovieAnalysisSolid[] = environmentContextSolids(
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
          sun: normalize(instant.sun),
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
  const mean: number = averageIlluminance(totals);
  const skyMean: number = averageIlluminance(diffuse);

  const metrics: IAutoMovieAnalysisMetric[] = [
    metric(
      "workplane.direct.illuminance",
      "lx",
      instant === null ? null : averageIlluminance(direct),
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
      instant === null ? null : averageIlluminance(daylight),
      instant === null ? noInstant : undefined,
    ),
    metric("workplane.artificial.illuminance", "lx", averageIlluminance(artificial)),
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
