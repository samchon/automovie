import type {
  AutoMovieVector2Tuple,
  IAutoMovieGeometryError,
  IAutoMovieLoftSectionJet,
  IAutoMovieLoftSectionPhase,
  IAutoMovieLoftViewRead,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieEngineLoftSectionNative } from "../../geometry/AutoMovieEngineLoftSectionNative";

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
  point?: IAutoMovieResult<AutoMovieEngineLoftSectionNative.IReader<AutoMovieVector2Tuple>, IAutoMovieGeometryError, null>;
  /*
   * Same immutable original values for the independently requested phase
   * capability.
   */
  values: IAutoMovieLoftViewRead.IValues;
  /*
   * Lazy original phase2 does not require physical station2.
   */
  phase?: IAutoMovieResult<AutoMovieEngineLoftSectionNative.IReader<IAutoMovieLoftSectionPhase>, IAutoMovieGeometryError, null>;
  /*
   * Lazily prepared actual physical2; failures are never cached as success.
   */
  jet?: IAutoMovieResult<AutoMovieEngineLoftSectionNative.IReader<IAutoMovieLoftSectionJet>, IAutoMovieGeometryError, null>;
}
