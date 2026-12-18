import type { IAutoMovieTransform } from "../geometry/primitive/IAutoMovieTransform";
import type { IAutoMovieAffordance } from "./IAutoMovieAffordance";

/** What draws a model's joints and sites as inspection marks. */
export namespace IAutoMovieMarkAffordances {
  /** The joints and sites and where their model stands. */
  export interface IProps {
    /** Inspection path of the model's object, such as `chair`. */
    path: string;

    /** The joints and sites, their frames in the model's space. */
    affordances: readonly IAutoMovieAffordance[];

    /** The model's frame in the world, with unit scale; the origin when absent. */
    placement?: IAutoMovieTransform | undefined;

    /**
     * Length of the arrow along each frame's `+Y`, metres.
     *
     * @exclusiveMinimum 0
     * @default 0.12
     */
    arrow?: number | undefined;
  }
}
