import type {
  IAutoMovieAffordance,
  IAutoMovieEnvironmentRideCar,
  IAutoMovieModel,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A car with its model read. */
export interface IRideCar {
  /** The car as stated. */
  readonly source: IAutoMovieEnvironmentRideCar;

  /** Its model. */
  readonly model: IAutoMovieModel;

  /** The box about it in its own frame. */
  readonly bounds: { min: IAutoMovieVector3; max: IAutoMovieVector3 };

  /** The site that riders board over, or `null` for none. */
  readonly boarding: IAutoMovieAffordance | null;

  /** Its frame at rest in the ride's. */
  readonly rest: IAutoMovieTransform;
}
