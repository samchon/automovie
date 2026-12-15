import type {
  AutoMovieVector3Tuple,
  IAutoMovieGeometryError,
} from "@automovie/interface";

import type { ISolidSurfaceJet1 } from "../solid-join/ISolidSurfaceJet1";

/**
 * Width-invariant contact-point reads cached per curve parameter `t` across
 * clamp retries inside one active `ISolidJoinComposeScope`.
 */
export interface ISolidRailContactCache {
  readonly a: ISolidSurfaceJet1;
  readonly b: ISolidSurfaceJet1;
  readonly aWarnings?: readonly IAutoMovieGeometryError[];
  readonly bWarnings?: readonly IAutoMovieGeometryError[];
  readonly normals: number;
  readonly nA: AutoMovieVector3Tuple;
  readonly nB: AutoMovieVector3Tuple;
  hostComputed: boolean;
  hostToward: number;
  hostAcross: [number, number] | null;
  hostQuantities: Readonly<Record<string, number>> | null;
  hostPlane: AutoMovieVector3Tuple | null;
  hostWorldAcross: AutoMovieVector3Tuple | null;
}
