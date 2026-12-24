import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieViewLoft } from "../../geometry/loft/IAutoMovieViewLoft";

/** One requested source occurrence, scoped to one construction invocation. */
export interface IConstructionSourceSlot {
  /** Structural admission encountered this exact source declaration. */
  declared: boolean;

  /** The generating loft before local overrides, or its original refusal. */
  result?: IAutoMovieResult<IAutoMovieViewLoft.IResult, IAutoMovieGeometryError, null>;
}
