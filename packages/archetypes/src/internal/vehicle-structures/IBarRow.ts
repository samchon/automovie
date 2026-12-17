import type {
  IAutoMovieModelElement,
  IAutoMovieModelShapeStrut,
} from "@automovie/interface";

/** One round bar between two places, as a row of a vehicle's parts. */
export interface IBarRow
  extends Omit<IAutoMovieModelElement, "shape">,
    Omit<IAutoMovieModelShapeStrut, "type"> {}
