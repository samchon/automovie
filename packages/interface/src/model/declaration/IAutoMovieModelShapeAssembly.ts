import type { IAutoMovieModelDeclaration } from "./IAutoMovieModelDeclaration";

/**
 * A whole declared model as one part: a carriage's bench, a limber's gun.
 *
 * Its parts, joints, sites and lines keep their ids under `<part>/`, and its
 * mass adds to the enclosing model's stated mass. Connect it by an anchor on one
 * of its own parts, `<part>/<inner part>`.
 *
 * Follows CadQuery's `assembly.py` (`Assembly.add` and `Assembly._flatten`).
 */
export interface IAutoMovieModelShapeAssembly {
  /** Discriminator. */
  type: "assembly";

  /** The placed model. */
  model: IAutoMovieModelDeclaration;
}
