import type {
  AutoMovieVector3Tuple,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieEngineSolidVector } from "../../geometry/AutoMovieEngineSolidVector";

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
  const normal: AutoMovieVector3Tuple | null = AutoMovieEngineSolidVector.unit(
    AutoMovieEngineSolidVector.cross(host.u, host.v),
  );
  if (normal === null) return null;
  const along: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.add(
    AutoMovieEngineSolidVector.scale(e1, tangent[0]),
    AutoMovieEngineSolidVector.scale(e2, tangent[1]),
  );
  const mixed: number = AutoMovieEngineSolidVector.dot(host.u, host.v);
  const chart: [number, number] | null = AutoMovieEngineSolidVector.solve2(
    AutoMovieEngineSolidVector.dot(host.u, host.u),
    mixed,
    mixed,
    AutoMovieEngineSolidVector.dot(host.v, host.v),
    [
      AutoMovieEngineSolidVector.dot(host.u, along),
      AutoMovieEngineSolidVector.dot(host.v, along),
    ],
  );
  const p: number = AutoMovieEngineSolidVector.dot(normal, e1);
  const q: number = AutoMovieEngineSolidVector.dot(normal, e2);
  const square: number = p * p + q * q;
  if (chart === null || square <= 1e-12) return null;
  const [u, v]: [number, number] = chart;
  const wanted: number =
    u * u * AutoMovieEngineSolidVector.dot(normal, host.uu) +
    2 * u * v * AutoMovieEngineSolidVector.dot(normal, host.uv) +
    v * v * AutoMovieEngineSolidVector.dot(normal, host.vv);
  const gain: number = (wanted - p * acceleration[0] - q * acceleration[1]) / square;
  return [p * gain, q * gain];
}
