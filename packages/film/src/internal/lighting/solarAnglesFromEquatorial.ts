import { AutoMovieGeometryMath } from "@automovie/geometry";

const DEG_TO_RAD: number = Math.PI / 180;
const RAD_TO_DEG: number = 180 / Math.PI;

/**
 * Derive geometric solar elevation and azimuth clockwise from north from
 * latitude, solar declination and solar hour angle without atmospheric
 * refraction (#8792 D9).
 *
 * `sin(h) = sin(phi) * sin(delta) + cos(phi) * cos(delta) * cos(H)`
 *
 * @reference Jean Meeus, "Astronomical Algorithms" (2nd ed., 1998), ch. 13.
 */
export function solarAnglesFromEquatorial(
  latitudeDeg: number,
  declinationDeg: number,
  hourAngleDeg: number,
): {
  readonly elevationDeg: number;
  readonly azimuthDeg: number;
} {
  const phi: number = latitudeDeg * DEG_TO_RAD;
  const delta: number = declinationDeg * DEG_TO_RAD;
  const hRad: number = hourAngleDeg * DEG_TO_RAD;

  const sinPhi: number = AutoMovieGeometryMath.sin(phi);
  const cosPhi: number = AutoMovieGeometryMath.cos(phi);
  const sinDelta: number = AutoMovieGeometryMath.sin(delta);
  const cosDelta: number = AutoMovieGeometryMath.cos(delta);
  const sinH: number = AutoMovieGeometryMath.sin(hRad);
  const cosH: number = AutoMovieGeometryMath.cos(hRad);

  const sinElev: number = Math.max(
    -1,
    Math.min(1, sinPhi * sinDelta + cosPhi * cosDelta * cosH),
  );
  const elevationDeg: number = AutoMovieGeometryMath.asin(sinElev) * RAD_TO_DEG;

  // Azimuth measured clockwise from north (0 = N, 90 = E, 180 = S, 270 = W).
  const sinAz: number = -cosDelta * sinH;
  const cosAz: number = sinDelta * cosPhi - cosDelta * sinPhi * cosH;
  const rawAzDeg: number =
    AutoMovieGeometryMath.atan2(sinAz, cosAz) * RAD_TO_DEG;
  const azimuthDeg: number = ((rawAzDeg % 360) + 360) % 360;

  return { elevationDeg, azimuthDeg };
}
