import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryTolerance,
} from "@automovie/geometry";
import type {
  IAutoMovieColor,
  IAutoMovieDirectionalLight,
  IAutoMovieSceneSky,
  IAutoMovieVector3,
} from "@automovie/interface";

import { solarAnglesFromEquatorial } from "./solarAnglesFromEquatorial";

const DEG_TO_RAD: number = Math.PI / 180;
const RAD_TO_DEG: number = 180 / Math.PI;
const DIRECTION_MISMATCH_LIMIT_DEG: number =
  AutoMovieGeometryTolerance.POLICY.maxRotationDegrees;
const SOLAR_CONSTANT_LUX: number = 128_000;

interface IResolvedSkyFinding {
  readonly path: string;
  readonly reason: string;
}

interface IResolvedSkySource {
  readonly id: string;
  /** Unit vector pointing toward the source in the environment frame. */
  readonly direction: IAutoMovieVector3;
  /** Linear RGB colour / radiance. */
  readonly color: IAutoMovieColor;
  /** Illuminance / intensity scale (lux-equivalent for physical sun). */
  readonly illuminance: number;
  readonly authoredOverride: boolean;
}

interface IResolvedSkyState {
  readonly success: boolean;
  readonly sources: readonly IResolvedSkySource[];
  readonly background: IAutoMovieColor;
  readonly skyImageOverride: string | null;
  readonly solar: {
    readonly elevationDeg: number;
    readonly azimuthDeg: number;
    readonly declinationDeg: number | null;
    readonly hourAngleDeg: number | null;
    readonly equationOfTimeMinutes: number | null;
    readonly refraction: "none";
    readonly ephemeris: string;
  } | null;
  readonly findings: readonly IResolvedSkyFinding[];
}

/**
 * Prepare a shot's physical sun and sky solver from one `IAutoMovieSceneSky`
 * declaration, memoizing constant skies once per shot (#8792 D9).
 *
 * - Solar angles follow Jean Meeus ch. 13 without atmospheric refraction.
 * - Calendar solar declination and equation of time follow Spencer (1971)
 *   Fourier series (`< 0.035 deg` declination, `< 0.6 min` EoT error).
 * - Optical airmass follows Kasten & Young (1989) with Beer-Lambert RGB
 *   Rayleigh/Mie attenuation controlled by optional atmospheric turbidity/haze.
 * - Authored directional lights or sky images replace their own part while
 *   reporting direction mismatches exceeding 0.5 deg against the stated sun.
 *
 * @reference J. W. Spencer, "Fourier series representation of the position of the Sun", Search 2(5), 172 (1971).
 * @reference F. Kasten & A. T. Young, "Revised optical air mass tables and approximation formula", Applied Optics 28(22), 4735-4738 (1989).
 */
export function prepareSceneSky(props: {
  readonly sky: IAutoMovieSceneSky;
  readonly northBearingDeg?: number;
  readonly authoredLights?: readonly IAutoMovieDirectionalLight[];
  readonly authoredImage?: string | null;
  readonly hazeTurbidity?: number;
}): {
  readonly constant: boolean;
  readonly evaluations: number;
  read(seconds: number): IResolvedSkyState;
} {
  const { sky, authoredLights = [], authoredImage = null } = props;
  const northBearingDeg: number = props.northBearingDeg ?? 0;
  const constant: boolean =
    sky.type === "custom" || (sky.timeScale ?? 0) === 0;
  let evaluations: number = 0;

  function evaluate(seconds: number): IResolvedSkyState {
    ++evaluations;
    const findings: IResolvedSkyFinding[] = [];

    if (sky.type === "custom") {
      const sources: IResolvedSkySource[] = [];
      for (let i: number = 0; i < sky.sources.length; ++i) {
        const src = sky.sources[i]!;
        const len: number = AutoMovieGeometryMath.hypot(
          src.direction.x,
          src.direction.y,
          src.direction.z,
        );
        if (len <= 0 || len === Infinity) {
          findings.push({
            path: `sky.sources[${i}].direction`,
            reason: "Custom celestial source direction must be nonzero.",
          });
          continue;
        }
        sources.push({
          id: `sky-source-${i}`,
          direction: {
            x: src.direction.x / len,
            y: src.direction.y / len,
            z: src.direction.z / len,
          },
          color: src.radiance,
          illuminance: Math.max(src.radiance.r, src.radiance.g, src.radiance.b),
          authoredOverride: false,
        });
      }
      const background: IAutoMovieColor =
        sky.background ?? { r: 0, g: 0, b: 0, a: 1, hex: null };
      return {
        success: findings.length === 0,
        sources,
        background,
        skyImageOverride: authoredImage,
        solar: null,
        findings,
      };
    }

    const timeOffsetHours: number = ((sky.timeScale ?? 0) * seconds) / 3600;
    const rawTurbidity: number = props.hazeTurbidity ?? sky.turbidity ?? 2;
    const turbidity: number = Math.max(1, rawTurbidity);

    let elevationDeg: number = 0;
    let azimuthDeg: number = 0;
    let declinationDeg: number | null = null;
    let hourAngleDeg: number | null = null;
    let equationOfTimeMinutes: number | null = null;
    let validSolar: boolean = true;

    if (sky.type === "angles") {
      if (
        sky.elevationDeg < -90 ||
        sky.elevationDeg > 90 ||
        Math.abs(sky.azimuthDeg) === Infinity
      ) {
        findings.push({
          path: "sky",
          reason: "Solar elevation must lie in [-90, 90] degrees.",
        });
        validSolar = false;
      } else {
        elevationDeg = sky.elevationDeg;
        azimuthDeg = ((sky.azimuthDeg % 360) + 360) % 360;
      }
    } else if (sky.type === "solar-time") {
      const doy: number | null = parseDayOfYear(sky.date);
      if (doy === null) {
        findings.push({
          path: "sky.date",
          reason: `Invalid ISO calendar date ${JSON.stringify(sky.date)}.`,
        });
        validSolar = false;
      }
      if (sky.latitudeDeg < -90 || sky.latitudeDeg > 90) {
        findings.push({
          path: "sky.latitudeDeg",
          reason: "Latitude must lie in [-90, 90] degrees.",
        });
        validSolar = false;
      }
      if (validSolar && doy !== null) {
        const solarHours: number = sky.apparentSolarHours + timeOffsetHours;
        const ephem = spencerEphemeris(doy, solarHours);
        declinationDeg = ephem.declinationDeg;
        equationOfTimeMinutes = ephem.equationOfTimeMinutes;
        hourAngleDeg = (solarHours - 12) * 15;
        const angles = solarAnglesFromEquatorial(
          sky.latitudeDeg,
          declinationDeg,
          hourAngleDeg,
        );
        elevationDeg = angles.elevationDeg;
        azimuthDeg = angles.azimuthDeg;
      }
    } else {
      // sky.type === "clock"
      const doy: number | null = parseDayOfYear(sky.date);
      if (doy === null) {
        findings.push({
          path: "sky.date",
          reason: `Invalid ISO calendar date ${JSON.stringify(sky.date)}.`,
        });
        validSolar = false;
      }
      if (sky.latitudeDeg < -90 || sky.latitudeDeg > 90) {
        findings.push({
          path: "sky.latitudeDeg",
          reason: "Latitude must lie in [-90, 90] degrees.",
        });
        validSolar = false;
      }
      if (
        typeof sky.longitudeDeg !== "number" ||
        sky.longitudeDeg < -180 ||
        sky.longitudeDeg > 180
      ) {
        findings.push({
          path: "sky.longitudeDeg",
          reason:
            "Clock sky requires a longitude in [-180, 180] degrees because two sites on one clock see different hour angles.",
        });
        validSolar = false;
      }
      if (validSolar && doy !== null) {
        const utcHours: number =
          sky.clockHours + timeOffsetHours - sky.utcOffsetMinutes / 60;
        const ephem = spencerEphemeris(doy, utcHours);
        declinationDeg = ephem.declinationDeg;
        equationOfTimeMinutes = ephem.equationOfTimeMinutes;
        const apparentSolarHours: number =
          utcHours + sky.longitudeDeg / 15 + equationOfTimeMinutes / 60;
        hourAngleDeg = (apparentSolarHours - 12) * 15;
        const angles = solarAnglesFromEquatorial(
          sky.latitudeDeg,
          declinationDeg,
          hourAngleDeg,
        );
        elevationDeg = angles.elevationDeg;
        azimuthDeg = angles.azimuthDeg;
      }
    }

    if (!validSolar) {
      return {
        success: false,
        sources: [],
        background: { r: 0, g: 0, b: 0, a: 1, hex: null },
        skyImageOverride: authoredImage,
        solar: null,
        findings,
      };
    }

    // Rotate azimuth by environment northBearingDeg clockwise from +Z toward +X
    // matching IAutoMovieEnvironmentDeclaration.northBearingDeg (#8924).
    const worldAzRad: number = (azimuthDeg + northBearingDeg) * DEG_TO_RAD;
    const elevRad: number = elevationDeg * DEG_TO_RAD;
    const cosElev: number = AutoMovieGeometryMath.cos(elevRad);
    const derivedDir: IAutoMovieVector3 = {
      x: cosElev * AutoMovieGeometryMath.sin(worldAzRad),
      y: AutoMovieGeometryMath.sin(elevRad),
      z: cosElev * AutoMovieGeometryMath.cos(worldAzRad),
    };

    const { sunColor, sunIlluminance, skyRadiance } = evaluateAtmosphericLight(
      elevationDeg,
      turbidity,
    );

    const sources: IResolvedSkySource[] = [];
    if (authoredLights.length > 0) {
      for (const light of authoredLights) {
        // Directional light shines along local -Z; direction toward the sun is +Z rotated by light.transform.rotation.
        const authoredDir: IAutoMovieVector3 =
          AutoMovieGeometryQuaternion.rotateVector(light.transform.rotation, {
            x: 0,
            y: 0,
            z: 1,
          });
        const aLen: number = AutoMovieGeometryMath.hypot(
          authoredDir.x,
          authoredDir.y,
          authoredDir.z,
        );
        const unitAuthored: IAutoMovieVector3 =
          aLen > 0
            ? {
                x: authoredDir.x / aLen,
                y: authoredDir.y / aLen,
                z: authoredDir.z / aLen,
              }
            : derivedDir;
        const dot: number = Math.max(
          -1,
          Math.min(
            1,
            unitAuthored.x * derivedDir.x +
              unitAuthored.y * derivedDir.y +
              unitAuthored.z * derivedDir.z,
          ),
        );
        const diffDeg: number = AutoMovieGeometryMath.acos(dot) * RAD_TO_DEG;
        if (diffDeg > DIRECTION_MISMATCH_LIMIT_DEG) {
          findings.push({
            path: `lights.${light.id}`,
            reason: `Authored directional light "${light.id}" differs from derived sky sun direction by ${diffDeg.toFixed(2)} deg.`,
          });
        }
        sources.push({
          id: light.id,
          direction: unitAuthored,
          color: light.color,
          illuminance: light.intensity,
          authoredOverride: true,
        });
      }
    } else {
      sources.push({
        id: "sky:sun",
        direction: derivedDir,
        color: sunColor,
        illuminance: sunIlluminance,
        authoredOverride: false,
      });
    }

    return {
      success: true,
      sources,
      background: skyRadiance,
      skyImageOverride: authoredImage,
      solar: {
        elevationDeg,
        azimuthDeg,
        declinationDeg,
        hourAngleDeg,
        equationOfTimeMinutes,
        refraction: "none",
        ephemeris: "Spencer (1971) Fourier series + Meeus ch. 13",
      },
      findings,
    };
  }

  const cached: IResolvedSkyState | null = constant ? evaluate(0) : null;

  return {
    constant,
    get evaluations(): number {
      return evaluations;
    },
    read(seconds: number): IResolvedSkyState {
      return cached !== null ? cached : evaluate(seconds);
    },
  };
}

function parseDayOfYear(isoDate: string): number | null {
  const match: RegExpExecArray | null = /^(\d{4})-(\d{2})-(\d{2})$/u.exec(
    isoDate,
  );
  if (match === null) return null;
  const year: number = Number(match[1]!);
  const month: number = Number(match[2]!);
  const day: number = Number(match[3]!);
  if (month < 1 || month > 12 || day < 1) return null;
  const leap: boolean =
    (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const monthLengths: readonly number[] = [
    31,
    leap ? 29 : 28,
    31,
    30,
    31,
    30,
    31,
    31,
    30,
    31,
    30,
    31,
  ];
  if (day > monthLengths[month - 1]!) return null;
  let doy: number = day;
  for (let m: number = 0; m < month - 1; ++m) doy += monthLengths[m]!;
  return doy;
}

/** Spencer (1971) fractional-year Fourier declination and equation of time. */
function spencerEphemeris(
  dayOfYear: number,
  utcHours: number,
): { readonly declinationDeg: number; readonly equationOfTimeMinutes: number } {
  const gamma: number =
    ((2 * Math.PI) / 365) * (dayOfYear - 1 + (utcHours - 12) / 24);
  const sin1: number = AutoMovieGeometryMath.sin(gamma);
  const cos1: number = AutoMovieGeometryMath.cos(gamma);
  const sin2: number = AutoMovieGeometryMath.sin(2 * gamma);
  const cos2: number = AutoMovieGeometryMath.cos(2 * gamma);
  const sin3: number = AutoMovieGeometryMath.sin(3 * gamma);
  const cos3: number = AutoMovieGeometryMath.cos(3 * gamma);

  const declRad: number =
    0.006918 -
    0.399912 * cos1 +
    0.070257 * sin1 -
    0.006758 * cos2 +
    0.000907 * sin2 -
    0.002697 * cos3 +
    0.00148 * sin3;

  const eotMinutes: number =
    229.18 *
    (0.000075 +
      0.001868 * cos1 -
      0.032077 * sin1 -
      0.014615 * cos2 -
      0.040849 * sin2);

  return {
    declinationDeg: declRad * RAD_TO_DEG,
    equationOfTimeMinutes: eotMinutes,
  };
}

/** Kasten & Young (1989) airmass + Beer-Lambert RGB solar transmittance and sky radiance. */
function evaluateAtmosphericLight(
  elevationDeg: number,
  turbidity: number,
): {
  readonly sunColor: IAutoMovieColor;
  readonly sunIlluminance: number;
  readonly skyRadiance: IAutoMovieColor;
} {
  if (elevationDeg <= 0) {
    return {
      sunColor: { r: 0, g: 0, b: 0, a: 1, hex: null },
      sunIlluminance: 0,
      skyRadiance: { r: 0, g: 0, b: 0, a: 1, hex: null },
    };
  }
  const sinElev: number = AutoMovieGeometryMath.sin(elevationDeg * DEG_TO_RAD);
  const airmass: number =
    1 /
    (sinElev +
      0.50572 * AutoMovieGeometryMath.pow(elevationDeg + 6.07995, -1.6364));
  // Wavelength-dependent Rayleigh + turbidity Mie optical depths (R=650nm, G=550nm, B=450nm).
  const mie: number = 0.04 * (turbidity - 1);
  const tr: number = AutoMovieGeometryMath.exp(-(0.055 + mie) * airmass);
  const tg: number = AutoMovieGeometryMath.exp(-(0.115 + mie) * airmass);
  const tb: number = AutoMovieGeometryMath.exp(-(0.245 + mie) * airmass);
  const peak: number = Math.max(tr, tg, tb, 1e-6);
  const sunColor: IAutoMovieColor = {
    r: tr / peak,
    g: tg / peak,
    b: tb / peak,
    a: 1,
    hex: null,
  };
  const sunIlluminance: number =
    SOLAR_CONSTANT_LUX * (0.2126 * tr + 0.7152 * tg + 0.0722 * tb) * sinElev;
  // Diffuse scattered sky radiance rises with elevation and blue Rayleigh share.
  const skyScale: number = 0.15 * sinElev;
  const skyRadiance: IAutoMovieColor = {
    r: skyScale * (0.35 + 0.1 * (turbidity - 1)),
    g: skyScale * (0.58 + 0.08 * (turbidity - 1)),
    b: skyScale * 1.0,
    a: 1,
    hex: null,
  };
  return { sunColor, sunIlluminance, skyRadiance };
}
