import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IDiscs } from "./IDiscs";
import type { IHit } from "./IHit";
import type { IObstacle } from "./IObstacle";
import type { SignedDistance } from "./SignedDistance";

/** One obstacle at one evaluation. */
export interface IPlaced {
  velocity: IAutoMovieVector3;
  /** Horizontal speed of the velocity, shared by every walker. */
  readonly speed: number;
  distance: SignedDistance;
  polygon: (
    px: number,
    pz: number,
    ux: number,
    uz: number,
    r: number,
    discs: IDiscs,
  ) => IHit | null;
  line: IObstacle;
}
