import type {
  IAutoMovieSolveSunPosition,
  IAutoMovieSunPosition,
} from "@automovie/interface";

import { positiveModulo } from "../scalar-arithmetic/scalarArithmetic/positiveModulo";
import { EARTH_RADIUS } from "./EARTH_RADIUS";
import { POLAR_RATIO } from "./POLAR_RATIO";
import { RADIAN } from "./RADIAN";
import { REFRACTION_FLOOR } from "./REFRACTION_FLOOR";
import { assertSite } from "./assertSite";
import { julianDay } from "./julianDay";

export function solveSunPosition(
  props: IAutoMovieSolveSunPosition.IProps,
): IAutoMovieSunPosition {
  const height: number = props.elevation ?? 0;
  const pressure: number = props.pressure ?? 1013.25;
  const temperature: number = props.temperature ?? 10;
  assertSite(props, pressure, temperature);

  const jd: number = julianDay(props.utc);
  const t: number = (jd - 2451545) / 36525;

  // Meeus chapter 25: the sun's geometric longitude and distance.
  const meanLongitude: number = 280.46646 + 36000.76983 * t + 0.0003032 * t * t;
  const meanAnomaly: number = 357.52911 + 35999.05029 * t - 0.0001537 * t * t;
  const eccentricity: number =
    0.016708634 - 0.000042037 * t - 0.0000001267 * t * t;
  const centre: number =
    (1.914602 - 0.004817 * t - 0.000014 * t * t) *
      Math.sin(meanAnomaly * RADIAN) +
    (0.019993 - 0.000101 * t) * Math.sin(2 * meanAnomaly * RADIAN) +
    0.000289 * Math.sin(3 * meanAnomaly * RADIAN);
  const trueAnomaly: number = meanAnomaly + centre;
  const radius: number =
    (1.000001018 * (1 - eccentricity * eccentricity)) /
    (1 + eccentricity * Math.cos(trueAnomaly * RADIAN));

  // The principal nutation term, 17.20 arcseconds in sin Ω, corrects both the
  // apparent longitude and the sidereal time; 0.00569 degrees is aberration.
  const node: number = 125.04 - 1934.136 * t;
  const nutation: number = -0.00478 * Math.sin(node * RADIAN);
  const longitude: number = meanLongitude + centre - 0.00569 + nutation;
  const obliquity: number =
    23 +
    26 / 60 +
    (21.448 - 46.815 * t - 0.00059 * t * t + 0.001813 * t * t * t) / 3600 +
    0.00256 * Math.cos(node * RADIAN);
  const rightAscension: number = Math.atan2(
    Math.cos(obliquity * RADIAN) * Math.sin(longitude * RADIAN),
    Math.cos(longitude * RADIAN),
  );
  const declination: number = Math.asin(
    Math.sin(obliquity * RADIAN) * Math.sin(longitude * RADIAN),
  );

  // Meeus equation 12.4 plus the equation of the equinoxes.
  const sidereal: number =
    280.46061837 +
    360.98564736629 * (jd - 2451545) +
    0.000387933 * t * t -
    (t * t * t) / 38710000 +
    nutation * Math.cos(obliquity * RADIAN);
  const hourAngle: number =
    (sidereal + props.longitude) * RADIAN - rightAscension;

  // Reda and Andreas equations 26 to 37: parallax at the observer.
  const latitude: number = props.latitude * RADIAN;
  const parallax: number = (8.794 / (3600 * radius)) * RADIAN;
  const reduced: number = Math.atan(POLAR_RATIO * Math.tan(latitude));
  const x: number =
    Math.cos(reduced) + (height / EARTH_RADIUS) * Math.cos(latitude);
  const y: number =
    POLAR_RATIO * Math.sin(reduced) +
    (height / EARTH_RADIUS) * Math.sin(latitude);
  const denominator: number =
    Math.cos(declination) - x * Math.sin(parallax) * Math.cos(hourAngle);
  const shift: number = Math.atan2(
    -x * Math.sin(parallax) * Math.sin(hourAngle),
    denominator,
  );
  const topocentricDeclination: number = Math.atan2(
    (Math.sin(declination) - y * Math.sin(parallax)) * Math.cos(shift),
    denominator,
  );
  const topocentricHour: number = hourAngle - shift;

  const geometric: number =
    Math.asin(
      Math.sin(latitude) * Math.sin(topocentricDeclination) +
        Math.cos(latitude) *
          Math.cos(topocentricDeclination) *
          Math.cos(topocentricHour),
    ) / RADIAN;
  const refraction: number =
    geometric >= REFRACTION_FLOOR
      ? ((pressure / 1010) * (283 / (273 + temperature)) * 1.02) /
        (60 * Math.tan((geometric + 10.3 / (geometric + 5.11)) * RADIAN))
      : 0;
  const elevation: number = geometric + refraction;

  // Reda and Andreas equations 44 to 46: the astronomers' azimuth, measured
  // westward from south, turned to the navigators' bearing from north.
  const astronomers: number =
    Math.atan2(
      Math.sin(topocentricHour),
      Math.cos(topocentricHour) * Math.sin(latitude) -
        Math.tan(topocentricDeclination) * Math.cos(latitude),
    ) / RADIAN;
  const azimuth: number = positiveModulo(astronomers + 180, 360);
  return { zenith: 90 - elevation, azimuth, elevation };
}
