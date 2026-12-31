import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelElement,
} from "@automovie/interface";

/** One box and the edge it is set on, as a row of a vehicle's parts. */
export interface IBoxRow extends Omit<IAutoMovieModelElement, "shape"> {
  /** Full width, height and depth, metres. */
  size: readonly [number, number, number];

  /** The place it is set on. */
  on: IAutoMovieModelAnchor;

  /** The box's own point that meets `on`; an axis left out is centred. */
  by?: IAutoMovieModelAnchor["align"];
}
