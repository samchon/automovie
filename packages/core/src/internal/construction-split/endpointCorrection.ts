import type {
  AutoMovieVector3Tuple,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieCoreSolidVector } from "../../geometry/solid/AutoMovieCoreSolidVector";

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
  const normal: AutoMovieVector3Tuple | null = AutoMovieCoreSolidVector.unit(
    AutoMovieCoreSolidVector.cross(host.u, host.v),
  );
  if (normal === null) return null;
  const along: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.add(
    AutoMovieCoreSolidVector.scale(e1, tangent[0]),
    AutoMovieCoreSolidVector.scale(e2, tangent[1]),
  );
  const mixed: number = AutoMovieCoreSolidVector.dot(host.u, host.v);
  const chart: [number, number] | null = AutoMovieCoreSolidVector.solve2(
    AutoMovieCoreSolidVector.dot(host.u, host.u),
    mixed,
    mixed,
    AutoMovieCoreSolidVector.dot(host.v, host.v),
    [
      AutoMovieCoreSolidVector.dot(host.u, along),
      AutoMovieCoreSolidVector.dot(host.v, along),
    ],
  );
  const p: number = AutoMovieCoreSolidVector.dot(normal, e1);
  const q: number = AutoMovieCoreSolidVector.dot(normal, e2);
  const square: number = p * p + q * q;
  if (chart === null || square <= 1e-12) return null;
  const [u, v]: [number, number] = chart;
  const wanted: number =
    u * u * AutoMovieCoreSolidVector.dot(normal, host.uu) +
    2 * u * v * AutoMovieCoreSolidVector.dot(normal, host.uv) +
    v * v * AutoMovieCoreSolidVector.dot(normal, host.vv);
  const gain: number = (wanted -
    p * acceleration[0] -
    q * acceleration[1]) /
    square;
  return [p * gain, q * gain];
}
