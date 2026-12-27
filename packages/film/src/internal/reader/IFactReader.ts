import type {
  AutoMovieStagingUnit,
  IAutoMovieCoordinateReference,
  IAutoMovieShotSpatialSelector,
  IAutoMovieVector3,
} from "@automovie/interface";

/** What a declared fact measures at one instant. A text says why it cannot be measured. */
export interface IFactReader {
  /** World point of an operand, metres. */
  point(selector: IAutoMovieShotSpatialSelector): IAutoMovieVector3 | string;

  /** Value of a coordinate of a body. A share has the sum of its parts. */
  coordinate(
    reference: IAutoMovieCoordinateReference,
  ): IFactReader.IMeasure | string;
}
export namespace IFactReader {
  /** A number with its unit. */
  export interface IMeasure {
    readonly value: number;
    readonly unit: AutoMovieStagingUnit;
  }
}
