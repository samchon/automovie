import type {
  IAutoMovieModelElement,
  IAutoMovieModelShapeStrut,
} from "@automovie/interface";

/** One bar between two places, as a row of a vehicle's parts. */
export interface IBarRow
  extends Omit<IAutoMovieModelElement, "shape">,
    Pick<
      IAutoMovieModelShapeStrut,
      "radius" | "section" | "from" | "to" | "round"
    > {}
