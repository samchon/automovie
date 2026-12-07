import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IDiscs as ISteerAutoMovieCrowdGeometryDiscs } from "../crowd-motion/steer-auto-movie-crowd-geometry/IDiscs";
import type { IHit as ISteerAutoMovieCrowdGeometryHit } from "../crowd-motion/steer-auto-movie-crowd-geometry/IHit";
import type { IObstacle as ISteerAutoMovieCrowdGeometryObstacle } from "../crowd-motion/steer-auto-movie-crowd-geometry/IObstacle";
import type { SignedDistance as SteerAutoMovieCrowdGeometrySignedDistance } from "../crowd-motion/steer-auto-movie-crowd-geometry/SignedDistance";

/** One obstacle at one evaluation. */
export interface IPlaced {
  velocity: IAutoMovieVector3;
  /** Horizontal speed of the velocity, shared by every walker. */
  readonly speed: number;
  distance: SteerAutoMovieCrowdGeometrySignedDistance;
  polygon: (
    px: number,
    pz: number,
    ux: number,
    uz: number,
    r: number,
    discs: ISteerAutoMovieCrowdGeometryDiscs,
  ) => ISteerAutoMovieCrowdGeometryHit | null;
  line: ISteerAutoMovieCrowdGeometryObstacle;
}
