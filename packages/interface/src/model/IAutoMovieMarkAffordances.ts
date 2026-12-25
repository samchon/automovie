import type { IAutoMovieTransform } from "../geometry/primitive/IAutoMovieTransform";
import type { IAutoMovieSubjectBox } from "../production/subject/IAutoMovieSubjectBox";
import type { IAutoMovieModelPlace } from "./IAutoMovieModelPlace";

/** What draws a model's joints and sites as inspection marks. */
export namespace IAutoMovieMarkAffordances {
  /** The joints and sites and where their model stands. */
  export interface IProps {
    /** Inspection path of the model's object, such as `chair`. */
    path: string;

    /** The joints and sites, their frames in the model's space. */
    affordances: readonly IAutoMovieModelPlace[];

    /** The model's frame in the world, with unit scale; the origin when absent. */
    placement?: IAutoMovieTransform | undefined;

    /**
     * The box of the drawn model, in metres. The arrow along each frame's `+Y`
     * is a fifth of its diagonal, so a ring and a ship show theirs alike.
     */
    bounds: IAutoMovieSubjectBox;
  }
}
