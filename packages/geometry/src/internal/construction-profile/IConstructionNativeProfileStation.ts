import type {
  AutoMovieVector2Tuple,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieLoftSectionJet } from "../../geometry/loft/IAutoMovieLoftSectionJet";
import type { IAutoMovieLoftSectionNative } from "../../geometry/loft/IAutoMovieLoftSectionNative";
import type { IAutoMovieLoftSectionPhase } from "../../geometry/loft/IAutoMovieLoftSectionPhase";
import type { IAutoMovieLoftViewRead } from "../../geometry/loft/IAutoMovieLoftViewRead";

/*
 * One caller-owned actual station preparation, independent of output density.
 */
export interface IConstructionNativeProfileStation {
  /*
   * Physical station, kernel millimetres.
   */
  at: number;
  /*
   * The original section has reduced to a single point.
   */
  collapsed: boolean;
  /** Lazily prepared original Point0. */
  point?: IAutoMovieResult<IAutoMovieLoftSectionNative.Reader<AutoMovieVector2Tuple>, IAutoMovieGeometryError, null>;
  /*
   * Same immutable original values for the independently requested phase
   * capability.
   */
  values: IAutoMovieLoftViewRead.IValues;
  /*
   * Lazy original phase2 does not require physical station2.
   */
  phase?: IAutoMovieResult<IAutoMovieLoftSectionNative.Reader<IAutoMovieLoftSectionPhase>, IAutoMovieGeometryError, null>;
  /*
   * Lazily prepared actual physical2; failures are never cached as success.
   */
  jet?: IAutoMovieResult<IAutoMovieLoftSectionNative.Reader<IAutoMovieLoftSectionJet>, IAutoMovieGeometryError, null>;
}
