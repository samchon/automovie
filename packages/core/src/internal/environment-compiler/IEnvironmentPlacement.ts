import type {
  IAutoMovieModel,
  IAutoMoviePropSpec,
  IAutoMovieTransform,
} from "@automovie/interface";

/** A model that an entry stands in the world. */
export interface IEnvironmentPlacement {
  /** Its node, `<environment>/<entry>` or a name below that. */
  readonly node: string;

  /**
   * The model. Its `id` is replaced: placements of the same object publish one
   * model, named after the first of them.
   */
  readonly model: IAutoMovieModel;

  /** Its world frame. */
  readonly frame: IAutoMovieTransform;

  /** Registers it as a prop, which then owns its model. */
  readonly prop?: Omit<IAutoMoviePropSpec, "node" | "model">;

  /**
   * It draws the ground that the form's surfaces state, so no report asks what
   * bears it or what it bears.
   */
  readonly ground?: true;
}
