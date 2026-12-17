import type { IAutoMovieModelDeclaration } from "../../model/declaration/IAutoMovieModelDeclaration";

/** A model that the model compiler builds from its declaration. */
export interface IAutoMovieEnvironmentModelSourceDeclared {
  /** Discriminator. */
  type: "declared";

  /**
   * What its family states. Equal declarations are compiled once, whatever their
   * `id`, which the entry replaces.
   */
  declaration: IAutoMovieModelDeclaration;
}
