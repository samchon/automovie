import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

/**
 * The wires drawn over one panel of a basket.
 *
 * @template D The family's dimensions.
 */
export interface IWirePanel<D extends string> {
  /** The undrawn box that weighs and collides for the wires. */
  panel: string;

  /** The panel's extent along the net's own X and Y, metres. */
  across: IAutoMovieModelDeclaration.IBind<number, D>;
  up: IAutoMovieModelDeclaration.IBind<number, D>;

  /** How the net's Y and X lie in the panel; as the panel's own when absent. */
  facing?: IAutoMovieModelAnchor["facing"];
}
