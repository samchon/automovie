import type {
  IAutoMovieAffordanceCoupling,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ICarWheelStation } from "./ICarWheelStation";

/**
 * Lazily demanded wheel layout of one admitted draw. Writers replace a record
 * instead of mutating it, so an earlier snapshot sharing it stays unchanged.
 */
export interface ICarWheelFacts {
  /** Wheel centres in model metres. */
  centres?: Partial<Record<ICarWheelStation["name"], IAutoMovieVector3>>;
  /** Steering rows, independent of tyre radius. */
  rows?: Partial<Record<ICarWheelStation["name"], IAutoMovieAffordanceCoupling.IPoint[]>>;
}
