import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

/**
 * The least displacement in the seam plane that makes its endpoint
 * acceleration have the host's normal component along the common tangent.
 */
export function endpointCorrection(
  host: IAutoMovieSolidSurface.IJet,
  tangent: readonly [number, number],
  e1: AutoMovieVector3Tuple,
  e2: AutoMovieVector3Tuple,
  acceleration: readonly [number, number],
): [number, number] | null {
  const normal: AutoMovieVector3Tuple | null = AutoMovieGeometrySolidVector.unit(
    AutoMovieGeometrySolidVector.cross(host.u, host.v),
  );
  if (normal === null) return null;
  const along: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(
    AutoMovieGeometrySolidVector.scale(e1, tangent[0]),
    AutoMovieGeometrySolidVector.scale(e2, tangent[1]),
  );
  const mixed: number = AutoMovieGeometrySolidVector.dot(host.u, host.v);
  const chart: [number, number] | null = AutoMovieGeometrySolidVector.solve2(
    AutoMovieGeometrySolidVector.dot(host.u, host.u),
    mixed,
    mixed,
    AutoMovieGeometrySolidVector.dot(host.v, host.v),
    [
      AutoMovieGeometrySolidVector.dot(host.u, along),
      AutoMovieGeometrySolidVector.dot(host.v, along),
    ],
  );
  const p: number = AutoMovieGeometrySolidVector.dot(normal, e1);
  const q: number = AutoMovieGeometrySolidVector.dot(normal, e2);
  const square: number = p * p + q * q;
  if (chart === null || square <= 1e-12) return null;
  const [u, v]: [number, number] = chart;
  const wanted: number =
    u * u * AutoMovieGeometrySolidVector.dot(normal, host.uu) +
    2 * u * v * AutoMovieGeometrySolidVector.dot(normal, host.uv) +
    v * v * AutoMovieGeometrySolidVector.dot(normal, host.vv);
  const gain: number = (wanted -
    p * acceleration[0] -
    q * acceleration[1]) /
    square;
  return [p * gain, q * gain];
}
