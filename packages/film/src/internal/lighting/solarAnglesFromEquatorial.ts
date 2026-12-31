import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

const DEG_TO_RAD: number = Math.PI / 180;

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

  // The direction to the sun with x east, y up and z north. All three parts give the elevation,
  // since the arcsine of its height alone loses half the digits near the zenith.
  const sun: IAutoMovieVector3 = {
    x: -cosDelta * sinH,
    y: sinPhi * sinDelta + cosPhi * cosDelta * cosH,
    z: sinDelta * cosPhi - cosDelta * sinPhi * cosH,
  };
  return {
    elevationDeg: AutoMovieGeometryVector3.elevation(sun),
    // 0 = N, 90 = E, 180 = S, 270 = W.
    azimuthDeg: AutoMovieGeometryMath.positiveModulo(
      AutoMovieGeometryVector3.heading(sun),
      360,
    ),
  };
}
