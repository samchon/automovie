import type {
  IAutoMovieModelShape,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A box that a finish is told in, along the axes of the drawing. */
export interface IFinishCell {
  readonly half: IAutoMovieVector3;

  /** The middle of the box in the frame of the drawing. */
  readonly middle: IAutoMovieVector3;

  /** The part's shape, when the drawing takes the place of the whole part in its frame. */
  readonly shape?: IAutoMovieModelShape;

  /** Thickness of the wall that an extrusion states, which its shape has as rings by now. */
  readonly wall?: number;
}
