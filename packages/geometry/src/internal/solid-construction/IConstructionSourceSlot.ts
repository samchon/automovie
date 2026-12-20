import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieViewLoft,
} from "@automovie/interface";

/** One requested source occurrence, scoped to one construction invocation. */
export interface IConstructionSourceSlot {
  /** Structural admission encountered this exact source declaration. */
  declared: boolean;

  /** The generating loft before local overrides, or its original refusal. */
  result?: IAutoMovieResult<IAutoMovieViewLoft.IResult, IAutoMovieGeometryError, null>;
}
