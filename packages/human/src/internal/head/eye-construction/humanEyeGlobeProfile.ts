import {
  AutoMovieGeometryMath,
  AutoMovieGeometryMotionSampling,
  AutoMovieGeometrySolidBlend,
} from "@automovie/geometry";
import type { IAutoMovieHumanEyeGlobe } from "@automovie/interface";

import { humanEyeGlobeDerive } from "../eye-globe/humanEyeGlobeDerive";
import { humanEyeGlobeDimensions } from "../eye-globe/humanEyeGlobeDimensions";
import type { IHumanEyeGlobeParams } from "./IHumanEyeGlobeParams";
import type { IHumanEyeGlobeSection } from "./IHumanEyeGlobeSection";

/**
 * Derive a rotational eye-globe section profile and its anterior chamber
 * landmarks from the universal biometric globe dimensions scaled and seated by
 * injected `params`.
 *
 * Scientific and mathematical basis:
 * - The baseline anterior/posterior shell is derived from measured adult human
 *   ocular biometry (`humanEyeGlobeDimensions`: Bekerman 2014 CT diameters,
 *   Chen 2016 IOLMaster axial length/keratometry/ACD, Rufer 2005 white-to-white
 *   limbus radius), joined across the limbus over `params.limbalWidthMm` by an
 *   exact C2 quintic Hermite blend (`AutoMovieGeometrySolidBlend.basis`) matching
 *   position, first, and second radial derivatives of the corneal sphere and
 *   scleral ellipsoid.
 * - Pole-to-equator axial recession is quadratic in normalized radial fraction
 *   `(r / radial)^2`, whose polar derivative vanishes at both poles and the
 *   equator, guaranteeing C1 axial continuity across the full meridian.
 * - Anterior visible-cap advance uses a clamped C2 minimum-jerk smootherstep
 *   (`AutoMovieGeometryMotionSampling.prepareMinimumJerk().share`) over `[0, params.capBlendMm]`,
 *   advancing only the anterior hemisphere without perturbing the posterior
 *   orbit.
 *
 * Provisional limitations: the three-scalar axial recession warp and the
 * anterior visible-cap advance (`apexRecessionMm`, `equatorRecessionMm`,
 * `posteriorRecessionMm`, `visibleCapAdvanceMm`, `capBlendMm`) are immature
 * single-specimen empirical seating adjustments (`Own` / `ESTIMATE`) rather
 * than a full anatomical exophthalmometry and orbital-soft-tissue seating law.
 */
interface ICachedEyeGlobeProfile {
  readonly sections: readonly IHumanEyeGlobeSection[];
  readonly cornealApexMm: number;
  readonly chamberDatumMm: number;
}

const EYE_GLOBE_PROFILE_CACHE_LIMIT: number = 32;
const eyeGlobeProfileCache: Map<string, ICachedEyeGlobeProfile> = new Map();

export function humanEyeGlobeProfile(
  params: IHumanEyeGlobeParams,
): {
  readonly sections: IHumanEyeGlobeSection[];
  readonly cornealApexMm: number;
  readonly chamberDatumMm: number;
} {
  const dims: IAutoMovieHumanEyeGlobe.IDimensions = humanEyeGlobeDimensions;
  const maxLimbalWidthMm: number =
    2 * Math.min(dims.limbusRadius, dims.radial - dims.limbusRadius);
  if (!(params.globeDiameterMm > 0 && Number.isFinite(params.globeDiameterMm)))
    throw new Error("eye globe profile requires positive globeDiameterMm");
  if (!(params.capBlendMm > 0 && Number.isFinite(params.capBlendMm)))
    throw new Error("eye globe profile requires positive capBlendMm");
  if (!(params.limbalWidthMm > 0 && params.limbalWidthMm < maxLimbalWidthMm))
    throw new Error(
      "eye globe profile requires limbalWidthMm strictly inside the cornea-sclera span",
    );
  const cacheKey: string = eyeGlobeProfileCacheKey(params);
  const cached: ICachedEyeGlobeProfile | undefined =
    eyeGlobeProfileCache.get(cacheKey);
  if (cached !== undefined) {
    return {
      sections: cached.sections.slice(),
      cornealApexMm: cached.cornealApexMm,
      chamberDatumMm: cached.chamberDatumMm,
    };
  }
  if (
    !Number.isFinite(params.apexRecessionMm) ||
    !Number.isFinite(params.equatorRecessionMm) ||
    !Number.isFinite(params.posteriorRecessionMm) ||
    !Number.isFinite(params.visibleCapAdvanceMm)
  )
    throw new Error("eye globe profile requires finite seating distances");
  const globe: IAutoMovieHumanEyeGlobe.IDerived = humanEyeGlobeDerive();
  const globeScale: number = params.globeDiameterMm / (2 * dims.radial);
  const anterior: (radius: number) => number = globeAnterior(
    globe,
    dims,
    params.limbalWidthMm,
  );
  const visibleCap: (ratio: number) => number =
    AutoMovieGeometryMotionSampling.prepareMinimumJerk().share;
  const rawAngles: number[] = [
    ...Array.from(
      { length: 25 },
      (_: unknown, i: number): number => (Math.PI * i) / 24,
    ),
    ...Array.from({ length: 7 }, (_: unknown, i: number): number =>
      Math.asin(
        (dims.limbusRadius + params.limbalWidthMm * (i / 6 - 0.5)) /
          dims.radial,
      ),
    ),
  ].sort((a: number, b: number): number => b - a);
  const angles: number[] = [];
  for (const angle of rawAngles) {
    if (
      angles.length === 0 ||
      Math.abs(angles.at(-1)! - angle) > 1e-9
    ) {
      angles.push(angle);
    }
  }

  const sections: IHumanEyeGlobeSection[] = angles.map(
    (angle: number): IHumanEyeGlobeSection => {
      const r: number =
        angle === 0 || angle === Math.PI ? 0 : dims.radial * Math.sin(angle);
      const depth: number =
        angle <= Math.PI / 2 ? anterior(r) : globe.axial * Math.cos(angle);
      const reach: number = r * globeScale;
      const radiusShare: number = r / dims.radial;
      const recession: number =
        angle <= Math.PI / 2
          ? params.apexRecessionMm +
            (params.equatorRecessionMm - params.apexRecessionMm) *
              radiusShare ** 2
          : params.posteriorRecessionMm -
            (params.posteriorRecessionMm - params.equatorRecessionMm) *
              radiusShare ** 2;
      const depthMm: number = depth * globeScale - recession;
      return {
        station:
          depthMm +
          params.visibleCapAdvanceMm *
            visibleCap(depthMm / params.capBlendMm),
        upper: reach,
        lower: reach,
        lateral: reach,
        medial: reach,
      };
    },
  );

  // A rotational loft has one section per axial station. Reversed samples
  // would fold the meridian even if the two poles were still ordered.
  let previous: number = -Infinity;
  for (const section of sections) {
    if (!(Number.isFinite(section.station) && section.station > previous))
      throw new Error("eye globe profile requires increasing finite stations");
    previous = section.station;
    // The array belongs to its caller. Its scalar rows can be shared safely.
    Object.freeze(section);
  }
  const apexDepthMm: number = globe.apex * globeScale - params.apexRecessionMm;
  const cornealApexMm: number =
    apexDepthMm +
    params.visibleCapAdvanceMm * visibleCap(apexDepthMm / params.capBlendMm);
  const chamberDatumMm: number =
    cornealApexMm - dims.anteriorChamberDepth * globeScale;
  if (eyeGlobeProfileCache.size >= EYE_GLOBE_PROFILE_CACHE_LIMIT)
    eyeGlobeProfileCache.clear();
  eyeGlobeProfileCache.set(cacheKey, {
    sections: sections.slice(),
    cornealApexMm,
    chamberDatumMm,
  });
  return { sections, cornealApexMm, chamberDatumMm };
}

function eyeGlobeProfileCacheKey(params: IHumanEyeGlobeParams): string {
  return [
    params.globeDiameterMm,
    params.limbalWidthMm,
    params.apexRecessionMm,
    params.equatorRecessionMm,
    params.posteriorRecessionMm,
    params.visibleCapAdvanceMm,
    params.capBlendMm,
  ].join("|");
}

function globeAnterior(
  globe: IAutoMovieHumanEyeGlobe.IDerived,
  dims: IAutoMovieHumanEyeGlobe.IDimensions,
  limbalWidthMm: number,
): (radius: number) => number {
  const { radial, cornealRadius, limbusRadius }: IAutoMovieHumanEyeGlobe.IDimensions = dims;
  const half: number = limbalWidthMm / 2;
  const inner: number = limbusRadius - half;
  const outer: number = limbusRadius + half;
  const cornea: (radius: number) => number = (radius: number): number =>
    Math.sqrt(cornealRadius * cornealRadius - radius * radius);
  const sclera: (radius: number) => number = (radius: number): number =>
    Math.sqrt(Math.max(0, radial * radial - radius * radius));
  const a: number = cornea(inner);
  const b: number = sclera(outer);
  const span: number = limbalWidthMm;
  const scale: number = globe.axial / radial;
  const jets: readonly number[] = [
    globe.cornealCentre + a,
    (-inner / a) * span,
    -((cornealRadius * cornealRadius) / AutoMovieGeometryMath.pow(a, 3)) * span * span,
    -((scale * radial * radial) / AutoMovieGeometryMath.pow(b, 3)) * span * span,
    ((-scale * outer) / b) * span,
    scale * b,
  ];
  return (radius: number): number => {
    if (radius <= inner) return globe.cornealCentre + cornea(radius);
    if (radius >= outer) return scale * sclera(radius);
    return AutoMovieGeometrySolidBlend.basis((radius - inner) / span)[0]!.reduce(
      (depth: number, weight: number, i: number): number =>
        depth + weight * jets[i]!,
      0,
    );
  };
}
